// TriageLens for Jira — Forge function entry point (Codegeist 2026).
// Semua handler action agent bersifat READ-ONLY (GET). Satu-satunya operasi
// tulis adalah triageResolver -> applyTriage, yang hanya jalan saat user
// menekan tombol "Apply" di issue panel — agent tidak pernah mengubah issue.
import { getIssueContext as fetchIssueContext } from './actions/fetch-issue-context.js';
import { findRelatedDocs as fetchRelatedDocs } from './actions/fetch-related-docs.js';
import { suggestAssignee as fetchAssigneeSuggestion } from './actions/suggest-assignee.js';
import { findRelatedWork as fetchRelatedWork } from './actions/find-related-work.js';
import { getTriageBrief, applyTriage } from './panel/resolver.js';

// ---- Rovo action handlers (payload = inputs + context, lihat docs rovo:action) ----
// Nama export HARUS sama dengan `handler: index.<nama>` di manifest.yml.

export async function getIssueContext(payload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  if (!issueKey) return { error: 'No issue key provided. Ask the user which issue to triage.' };
  return fetchIssueContext(issueKey);
}

export async function findRelatedDocs(payload, context) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  if (!issueKey) return { error: 'No issue key provided. Ask the user which issue to triage.' };
  return fetchRelatedDocs(issueKey, context?.cloudId || payload.context?.cloudId);
}

export async function suggestAssignee(payload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  if (!issueKey) return { error: 'No issue key provided. Ask the user which issue to triage.' };
  return fetchAssigneeSuggestion(issueKey);
}

export async function findRelatedWork(payload) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey;
  if (!issueKey) return { error: 'No issue key provided. Ask the user which issue to triage.' };
  return fetchRelatedWork(issueKey);
}

// ---- Issue panel resolver (dipanggil UI Kit via invoke) ----
// Tanpa @forge/resolver, event mentah dari bridge berbentuk
// { payload: {...}, context: {...} } — payload invoke ada di req.payload,
// BUKAN langsung di req. (Terbukti live 13 Des 2026: req.issueKey undefined
// padahal frontend mengirim { issueKey }.) Unwrap defensif untuk dua bentuk.
export async function triageResolver(req, context) {
  const payload = req?.payload ?? req ?? {};
  const cloudId = context?.cloudId || req?.context?.cloudId || payload.context?.cloudId;
  if (payload.action === 'applyTriage') {
    return applyTriage(payload.issueKey, payload.changes);
  }
  if (!payload.issueKey) {
    // DIAGNOSTIC SEMENTARA (13 Des 2026): tampilkan bentuk event yang diterima
    // supaya ketahuan payload invoke nyangkut di mana. HAPUS sebelum submit.
    const shape = JSON.stringify(req)?.slice(0, 600);
    const ctxKeys = context ? Object.keys(context).join(',') : 'no-context-arg';
    console.log('triageResolver received:', shape, '| context keys:', ctxKeys);
    return { error: `DEBUG event: ${shape} | context keys: ${ctxKeys}` };
  }
  // default: kembalikan brief triase lengkap untuk issue yang sedang dibuka
  return getTriageBrief(payload.issueKey, cloudId);
}
