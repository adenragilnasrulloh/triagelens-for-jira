// Issue panel resolver — TriageLens (Codegeist 2026).
// Dipanggil UI Kit panel via invoke('triage-resolver', { issueKey }) atau
// invoke('triage-resolver', { action: 'applyTriage', issueKey, changes }).
// getTriageBrief hanya MEMBACA (4 action). applyTriage MENULIS — dan hanya
// jalan saat user menekan tombol "Apply" di panel.
import api, { route } from '@forge/api';
import { getIssueContext } from '../actions/fetch-issue-context.js';
import { findRelatedDocs } from '../actions/fetch-related-docs.js';
import { suggestAssignee } from '../actions/suggest-assignee.js';
import { findRelatedWork } from '../actions/find-related-work.js';
import { draftTriageNote } from '../openrouter/triage-note.js';

export async function getTriageBrief(issueKey, cloudId) {
  if (!issueKey) return { error: 'No issue key. Open this panel from a Jira issue.' };
  const [ctx, docs, assignee, work] = await Promise.allSettled([
    getIssueContext(issueKey),
    findRelatedDocs(issueKey, cloudId),
    suggestAssignee(issueKey),
    findRelatedWork(issueKey),
  ]);
  const issue = ctx.status === 'fulfilled' && !ctx.value.error ? ctx.value : null;
  if (!issue) {
    return { issueKey, error: 'Could not read this issue. Check that the app has read:jira-work scope.' };
  }
  const precedent = work.status === 'fulfilled' && !work.value.error ? work.value.precedent || [] : [];
  const warnings = [];
  if (docs.status !== 'fulfilled' || docs.value?.error) warnings.push('Related docs could not be read.');
  // DIAGNOSTIC SEMENTARA (13 Des 2026): docs kosong → tampilkan source+note.
  if (docs.status === 'fulfilled' && !(docs.value?.docs?.length)) {
    warnings.push(`Docs diagnostic: source=${docs.value?.source} note=${docs.value?.note || '-'}`);
  }
  if (assignee.status !== 'fulfilled' || assignee.value?.error) warnings.push('Assignee suggestion unavailable.');
  if (work.status !== 'fulfilled' || work.value?.error) warnings.push('Precedent issues could not be read.');

  const priority = suggestPriority(issue, precedent);
  const suggestedLabels = suggestLabels(issue, precedent);
  const assigneeSuggestion = assignee.status === 'fulfilled' ? assignee.value?.suggestion || null : null;
  const relatedDocs = docs.status === 'fulfilled' ? docs.value?.docs || [] : [];

  // Catatan AI via OpenRouter (saran tambahan; gagal pun brief tetap tampil).
  // Timeout guard: panel tidak boleh nyangkut loading hanya karena AI lambat.
  const ai = await Promise.race([
    draftTriageNote(issue, precedent),
    new Promise((resolve) => setTimeout(() => resolve({ error: 'AI triage note timed out.' }), 8000)),
  ]);
  if (ai.error) warnings.push('AI triage note unavailable.');

  return {
    issueKey,
    summary: oneParagraphSummary(issue),
    aiNote: ai.note || null,
    suggestedPriority: priority,
    suggestedLabels,
    suggestedAssignee: assigneeSuggestion,
    docs: relatedDocs,
    precedent: precedent.slice(0, 3),
    warnings,
  };
}

// Heuristik transparan (bukan AI): kata kunci dampak + mayoritas preseden.
// Agent chat boleh menimpa rekomendasi ini dengan penalaran — panel hanya
// menampilkan saran awal yang bisa di-Apply.
function suggestPriority(issue, precedent) {
  const text = `${issue.summary} ${issue.description}`.toLowerCase();
  if (/(production (is )?down|outage|data loss|security breach|breach|exploit|blocks? (the )?release)/.test(text)) {
    return { level: 'P0', jiraPriority: 'Highest', reason: 'Keywords indicate production/security impact.' };
  }
  if (/(crash(es|ing)?|broken|not working|fails?|unusable|500 error)/.test(text)) {
    return { level: 'P1', jiraPriority: 'High', reason: 'Keywords indicate a major feature is broken.' };
  }
  // Permintaan fitur tanpa kata kerusakan: jangan ikut mayoritas preseden
  // (dark mode bukan P1 hanya karena issue lain High).
  if (/(dark mode|feature request|nice[ -]to[ -]have|enhancement|add .{0,30}(option|mode|support|button|setting))/.test(text)) {
    return { level: 'P3', jiraPriority: 'Low', reason: 'Reads as a feature request with no breakage keywords.' };
  }
  const counts = {};
  for (const p of precedent) {
    if (p.priority) counts[p.priority] = (counts[p.priority] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top) {
    const map = { Highest: 'P0', High: 'P1', Medium: 'P2', Low: 'P3', Lowest: 'P3' };
    return {
      level: map[top[0]] || 'P2',
      jiraPriority: top[0],
      reason: `Most similar past issues were ${top[0]} priority.`,
    };
  }
  return { level: 'P2', jiraPriority: 'Medium', reason: 'No strong signal; default to Medium.' };
}

function suggestLabels(issue, precedent) {
  const existing = new Set(issue.labels || []);
  const counts = {};
  for (const p of precedent) {
    for (const l of p.labels || []) {
      if (!existing.has(l)) counts[l] = (counts[l] || 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label]) => label);
}

function oneParagraphSummary(issue) {
  const desc = (issue.description || '').replace(/\s+/g, ' ').trim();
  if (desc) return desc.length > 280 ? desc.slice(0, 277) + '...' : desc;
  return issue.summary || 'No description.';
}

// ---- Apply (satu-satunya operasi tulis; hanya dari klik user di panel) ----
export async function applyTriage(issueKey, changes = {}) {
  if (!issueKey) return { ok: false, error: 'No issue key.' };
  const fields = {};
  if (changes.priority) fields.priority = { name: changes.priority };
  if (changes.assigneeAccountId) fields.assignee = { accountId: changes.assigneeAccountId };
  if (changes.labels) {
    // labels di Jira diganti utuh — gabungkan dulu dengan label yang ada.
    const ctx = await getIssueContext(issueKey);
    if (ctx.error) return { ok: false, error: ctx.error };
    fields.labels = [...new Set([...(ctx.labels || []), ...changes.labels])];
  }
  if (!Object.keys(fields).length) return { ok: false, error: 'Nothing to apply.' };
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}`,
    { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) }
  );
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Apply failed (HTTP ${res.status}). ${text.slice(0, 200)}` };
  }
  return { ok: true, applied: Object.keys(fields) };
}
