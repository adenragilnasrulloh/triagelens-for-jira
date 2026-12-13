// Action: find-related-docs (GET, read-only)
// Mencari Confluence pages yang relevan dengan satu Jira issue.
// Urutan: (1) Teamwork Graph persisted query (kalau queryKey sudah
// didaftarkan di Query Builder), (2) fallback pencarian Confluence via CQL.
// Mengembalikan max 3 halaman + sumbernya, supaya agent bisa mengutip.
import api, { route } from '@forge/api';
import { getIssueContext } from './fetch-issue-context.js';
import { queryTeamworkGraph } from '../teamwork-graph/client.js';
import { RELATED_DOCS_QUERY, RELATED_DOCS_QUERY_KEY, SITE_CLOUD_ID } from '../teamwork-graph/queries.js';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'when', 'after',
  'before', 'into', 'user', 'users', 'issue', 'error', 'please', 'should',
  'would', 'could', 'there', 'their', 'about', 'which', 'while', 'using',
]);

export async function findRelatedDocs(issueKey, cloudId) {
  const ctx = await getIssueContext(issueKey);
  if (ctx.error) return ctx;

  // 1) Teamwork Graph (persisted Cypher query — terdaftar, key di queries.js).
  // Query terdaftar memfilter issue by ARI, bukan key. Cloud ID harus milik
  // site tempat app ter-install (dari context Forge), bukan hardcoded —
  // SITE_CLOUD_ID hanya fallback untuk site dev asal.
  if (RELATED_DOCS_QUERY_KEY) {
    const issueAri = `ari:cloud:jira:${cloudId || SITE_CLOUD_ID}:issue/${ctx.id}`;
    const graph = await queryTeamworkGraph(RELATED_DOCS_QUERY, {
      queryKey: RELATED_DOCS_QUERY_KEY,
      queryParams: { issueAri },
    });
    const docs = extractDocsFromGraph(graph);
    if (docs.length) return { issueKey, source: 'teamwork-graph', docs: docs.slice(0, 3) };
    // graph kosong bukan error — lanjut ke fallback, tapi catat di hasil
  }

  // 2) Fallback: Confluence CQL search dari kata kunci summary issue
  const keywords = keywordsFrom(ctx.summary + ' ' + ctx.description);
  if (!keywords.length) {
    return { issueKey, source: 'none', docs: [], note: 'No keywords to search docs with.' };
  }
  const cql = keywords.map((k) => `text ~ "${k}"`).join(' OR ');
  // asApp, bukan asUser: app ter-install di Jira; requestConfluence asUser
  // balas 403 karena consent user untuk Confluence tidak ada. Scope
  // search:confluence + read:confluence-content.all sudah di manifest.
  const res = await api.asApp().requestConfluence(
    route`/wiki/rest/api/content/search?cql=${cql}&limit=3`
  );
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`[docs] Confluence search HTTP ${res.status}: ${body.slice(0, 300)}`);
    return {
      issueKey,
      source: 'none',
      docs: [],
      note: `Confluence search failed (HTTP ${res.status}); Teamwork Graph also returned nothing.`,
    };
  }
  const data = await res.json();
  const docs = (data.results || []).map((p) => ({
    title: p.title,
    url: p._links?.webui ? `https://api.atlassian.com${p._links.webui}` : null,
    space: p.space?.key || null,
  }));
  return {
    issueKey,
    source: docs.length ? 'confluence-search' : 'none',
    docs,
    note: RELATED_DOCS_QUERY_KEY
      ? undefined
      : 'Teamwork Graph query not registered yet — results are from Confluence search.',
  };
}

function keywordsFrom(text) {
  return [...new Set(
    (text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w))
  )].slice(0, 3);
}

// Hasil customQuery berbentuk edges -> node.columns[].value.nodes[].data.
// Kalau bentuknya tidak dikenali, kembalikan [] (bukan error) supaya
// fallback CQL tetap jalan.
function extractDocsFromGraph(graph) {
  if (!graph?.ok) return [];
  try {
    const edges = graph.data?.customQuery?.edges || [];
    const out = [];
    for (const edge of edges) {
      for (const col of edge.node?.columns || []) {
        for (const n of col.value?.nodes || []) {
          const d = n.data || {};
          if (d.title) out.push({ title: d.title, url: d.webUrl || null, space: d.space || null });
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}
