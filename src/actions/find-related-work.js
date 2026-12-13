// Action: find-related-work (GET, read-only)
// Mencari issue Jira sebelumnya yang mirip dengan issue ini (project,
// komponen, atau label yang sama) untuk dipakai sebagai preseden triase:
// bagaimana dulu diprioritaskan, siapa pemiliknya, dan bagaimana selesainya.
import api, { route } from '@forge/api';
import { getIssueContext } from './fetch-issue-context.js';

export async function findRelatedWork(issueKey) {
  const ctx = await getIssueContext(issueKey);
  if (ctx.error) return ctx;

  const jql = buildJql(ctx);
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&fields=summary,status,priority,assignee,labels,components&maxResults=5`
  );
  if (!res.ok) {
    return { issueKey, error: `Could not search related work (HTTP ${res.status}).` };
  }
  const data = await res.json();
  const related = (data.issues || []).map((issue) => {
    const f = issue.fields || {};
    return {
      key: issue.key,
      summary: f.summary || '',
      status: f.status?.name || null,
      priority: f.priority?.name || null,
      assignee: f.assignee?.displayName || null,
      labels: f.labels || [],
      components: (f.components || []).map((c) => c.name),
    };
  });
  return { issueKey, precedent: related };
}

function buildJql(ctx) {
  const parts = [`project = ${ctx.project}`, `key != ${ctx.key}`];
  const ors = [];
  if (ctx.components?.length) {
    ors.push(`component in (${ctx.components.map((c) => `"${c}"`).join(', ')})`);
  }
  if (ctx.labels?.length) {
    ors.push(`labels in (${ctx.labels.map((l) => `"${l}"`).join(', ')})`);
  }
  if (ors.length) parts.push(`(${ors.join(' OR ')})`);
  // ORDER BY bukan kondisi — jangan digabung pakai AND (JQL invalid,
  // search/jql balas HTTP 400 dan warning-nya generik di panel).
  return `${parts.join(' AND ')} ORDER BY updated DESC`;
}
