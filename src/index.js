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
export async function triageResolver(req, context) {
  if (req?.action === 'applyTriage') {
    return applyTriage(req.issueKey, req.changes);
  }
  // default: kembalikan brief triase lengkap untuk issue yang sedang dibuka
  return getTriageBrief(req?.issueKey, context?.cloudId);
}
