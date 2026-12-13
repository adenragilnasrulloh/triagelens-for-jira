// Action: suggest-assignee (GET, read-only)
// Menyarankan assignee dari dua sinyal:
//   (1) riwayat ownership — siapa yang mengerjakan issue serupa sebelumnya
//       (JQL: project + komponen/label yang sama, urutkan terbaru),
//   (2) beban kerja saat ini — via curated query Teamwork Graph
//       `atlassianUserAssignedJiraWorkItems` (kalau tersedia).
// Kalau kedua sinyal bertentangan, laporkan keduanya; jangan pura-pura yakin.
import api, { route } from '@forge/api';
import { getIssueContext } from './fetch-issue-context.js';
import { queryTeamworkGraph } from '../teamwork-graph/client.js';
import { USER_ASSIGNED_ITEMS_QUERY } from '../teamwork-graph/queries.js';

export async function suggestAssignee(issueKey) {
  const ctx = await getIssueContext(issueKey);
  if (ctx.error) return ctx;

  // Sinyal 1: ownership history dari issue serupa
  const jql = buildPrecedentJql(ctx);
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&fields=assignee,status&maxResults=20`
  );
  if (!res.ok) {
    return { issueKey, error: `Could not search precedent issues (HTTP ${res.status}).` };
  }
  const data = await res.json();
  const counts = new Map();
  for (const issue of data.issues || []) {
    const a = issue.fields?.assignee;
    if (!a) continue;
    const entry = counts.get(a.accountId) || { accountId: a.accountId, displayName: a.displayName, count: 0 };
    entry.count += 1;
    counts.set(a.accountId, entry);
  }
  const ranked = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 3);
  if (!ranked.length) {
    return {
      issueKey,
      suggestion: null,
      note: 'No past assignee found on similar issues in this project.',
    };
  }

  // Sinyal 2: beban kerja kandidat teratas via Teamwork Graph (best-effort)
  const suggestions = [];
  for (const candidate of ranked) {
    let workload = null;
    const graph = await queryTeamworkGraph(USER_ASSIGNED_ITEMS_QUERY, {
      userId: `ari:cloud:identity::user/${candidate.accountId}`,
    });
    if (graph.ok) {
      const items = graph.data?.atlassianUserAssignedJiraWorkItems?.edges || [];
      workload = items.length; // jumlah item yang sedang dipegang (max 25/page)
    }
    suggestions.push({ ...candidate, currentOpenItems: workload });
  }

  // Urutkan: pemilik precedent terbanyak dulu; kalau workload diketahui,
  // kandidat dengan beban paling ringan naik satu tingkat.
  suggestions.sort((a, b) => {
    if (a.currentOpenItems != null && b.currentOpenItems != null && a.currentOpenItems !== b.currentOpenItems) {
      return a.currentOpenItems - b.currentOpenItems;
    }
    return b.count - a.count;
  });

  return {
    issueKey,
    suggestion: suggestions[0],
    alternatives: suggestions.slice(1),
    note: suggestions[0].currentOpenItems == null
      ? 'Workload could not be read from the Teamwork Graph; ranking is by ownership history only.'
      : undefined,
  };
}

function buildPrecedentJql(ctx) {
  const parts = [`project = ${ctx.project}`, `key != ${ctx.key}`];
  if (ctx.components?.length) {
    parts.push(`component in (${ctx.components.map((c) => `"${c}"`).join(', ')})`);
  } else if (ctx.labels?.length) {
    parts.push(`labels in (${ctx.labels.map((l) => `"${l}"`).join(', ')})`);
  }
  // ORDER BY bukan kondisi — jangan digabung pakai AND (JQL invalid,
  // search/jql balas HTTP 400 dan warning-nya generik di panel).
  return `${parts.join(' AND ')} ORDER BY updated DESC`;
}
