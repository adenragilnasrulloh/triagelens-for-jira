// Teamwork Graph queries — TriageLens (Codegeist 2026).
//
// DUA CARA MEMBACA GRAPH (docs resmi, Preview 15 Okt 2026):
//   A. Curated queries — field GraphQL bertipe yang sudah disediakan
//      Atlassian (mis. atlassianUserAssignedJiraWorkItems,
//      confluencePageContributors). Tidak butuh registrasi; langsung panggil.
//   B. Persisted Cypher queries — tulis Cypher, daftarkan di Query Builder
//      (https://teamwork-graph.atlassian.com/query-builder), simpan queryKey,
//      lalu panggil lewat field customQuery. Raw `cypherQuery` TIDAK tersedia
//      untuk app baru.
//
// STATUS FILE INI (divalidasi 18 Nov 2026 terhadap schema LIVE
// https://triagelens-dev.atlassian.net/gateway/api/graphql/twg/schema + docs
// curated queries): argumen curated query adalah `userId` / `id` (BUKAN
// userAri/pageAri), node adalah UNION jadi wajib inline fragment, field
// JiraWorkItem adalah `summary` (bukan `title`), ConfluencePage pakai
// `webUrl` (bukan `url`). ECHO terverifikasi live (balik "Hello World!").
// Query curated via curl Basic auth DITOLAK graph_store (403
// UNAUTHENTICATED) — validasi live jalan lewat Query Builder di browser
// (SESSION auth). Query persisted masih TODO: daftarkan di Query Builder,
// lalu isi queryKey-nya.
//
// Aturan nama operasi: `namaPerusahaan_namaOperasi`, perusahaan >= 3 huruf,
// operasi >= 4 huruf. Di bawah: `triageLens_*` (10 + ...).

// ---- 0. Tes koneksi (terverifikasi dari tutorial resmi) ----
export const ECHO_QUERY = `
  query triageLens_echo {
    echo(myString: "Hello World!")
  }
`;

// ---- A. Curated queries (nama field terverifikasi; VALIDASI bentuknya di playground) ----
export const USER_ASSIGNED_ITEMS_QUERY = `
  # Tervalidasi 18 Nov 2026 vs schema live: arg userId (ID!), node = union
  # JiraWorkItem (wajib fragment), field summary (bukan title).
  query triageLens_userAssignedItems($userId: ID!) {
    atlassianUserAssignedJiraWorkItems(userId: $userId, first: 25) {
      edges {
        node {
          ... on JiraWorkItem {
            id
            key
            summary
            status {
              name
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const PAGE_CONTRIBUTORS_QUERY = `
  # Tervalidasi 18 Nov 2026 vs schema live: arg id (ID!), node = union
  # AtlassianUser (wajib fragment).
  query triageLens_pageContributors($id: ID!) {
    confluencePageContributors(id: $id, first: 25) {
      edges {
        node {
          ... on AtlassianUser {
            id
            name
            accountId
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

// ---- B. Persisted Cypher queries (TERDAFTAR 18 Nov 2026, 19:19 WIB) ----
// Query "triageLens-issue-linked-pages" terdaftar di TWG Labs untuk app ini.
// queryKey di bawah — JANGAN ubah tanpa mendaftarkan ulang query baru.
// Cypher terdaftar (persis): MATCH (issue:JiraWorkItem {ari: $issueAri})
// -[:content_entity_links_entity]->(page:ConfluencePage)
// RETURN collect(distinct page) as pages
// Catatan: filter pakai `ari`, BUKAN `key` — `key` bukan properti Cypher
// yang valid (2 penolakan UI membuktikannya); label JiraWorkItem, relasi
// content_entity_links_entity. Propagasi ~1 menit setelah registrasi.
// Cloud ID site triagelens-dev (dari /_edge/tenant_info) — dipakai untuk
// membangun ARI issue: ari:cloud:jira:{cloudId}:issue/{numericId}.
export const SITE_CLOUD_ID = 'f8e9a03e-78b8-4748-88d7-944811d12e74';
export const RELATED_DOCS_QUERY_KEY = '7118dbff-9ae4-485c-94ce-4e84cdba21bf';

// Cypher template — HARUS sama persis dengan yang terdaftar di TWG Labs.
export const RELATED_DOCS_CYPHER = `
MATCH (issue:JiraWorkItem {ari: $issueAri})-[:content_entity_links_entity]->(page:ConfluencePage)
RETURN collect(distinct page) as pages
`;

export const RELATED_DOCS_QUERY = `
  query triageLens_relatedDocs($queryKey: String!, $queryParams: CypherRequestParams) {
    customQuery(queryKey: $queryKey, queryParams: $queryParams, first: 25) {
      edges {
        node {
          columns {
            key
            value {
              __typename
              ... on CypherQueryResultListNode {
                nodes {
                  id
                  data {
                    __typename
                    ... on ConfluencePage {
                      id
                      title
                      webUrl
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;
