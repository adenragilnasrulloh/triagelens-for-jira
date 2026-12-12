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
// { call: { functionKey, payload: {...} }, context: { cloudId, extension, ... } }
// (terbukti live 13 Des 2026 via diagnostic echo di panel). Payload invoke ada
// di req.call.payload; product context (cloudId, extension.issue) di req.context.
export async function triageResolver(req, context) {
  const payload = req?.call?.payload ?? req?.payload ?? req ?? {};
  const cloudId = req?.context?.cloudId || context?.cloudId;
  const issueKey = payload.issueKey || req?.context?.extension?.issue?.key;
  if (payload.action === 'applyTriage') {
    return applyTriage(issueKey, payload.changes);
  }
  // default: kembalikan brief triase lengkap untuk issue yang sedang dibuka
  return getTriageBrief(issueKey, cloudId);
}
