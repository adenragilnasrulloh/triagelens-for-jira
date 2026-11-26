// Action: get-issue-context (GET, read-only)
// Membaca detail lengkap satu Jira issue via Jira REST API (asUser).
import api, { route } from '@forge/api';

const ISSUE_KEY_RE = /^[A-Z][A-Z0-9]+-\d+$/;

export async function getIssueContext(issueKey) {
  if (!ISSUE_KEY_RE.test(issueKey)) {
    return { error: `Invalid issue key "${issueKey}". Expected format like PROJ-123.` };
  }
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,priority,labels,components,assignee,reporter,project,issuetype,created`
  );
  if (!res.ok) {
    const text = await res.text();
    return { error: `Could not read ${issueKey} (HTTP ${res.status}). ${text.slice(0, 200)}` };
  }
  const issue = await res.json();
  const f = issue.fields || {};
  return {
    key: issue.key,
    id: issue.id, // numeric Jira issue id — dipakai untuk membangun ARI issue
    summary: f.summary || '',
    description: textFromAdf(f.description),
    status: f.status?.name || null,
    priority: f.priority?.name || null,
    labels: f.labels || [],
    components: (f.components || []).map((c) => c.name),
    assignee: f.assignee
      ? { displayName: f.assignee.displayName, accountId: f.assignee.accountId }
      : null,
    reporter: f.reporter?.displayName || null,
    project: f.project?.key || null,
    issueType: f.issuetype?.name || null,
    created: f.created || null,
  };
}

// Atlassian Document Format -> teks biasa (dibatasi ~2000 karakter supaya
// payload action tetap kecil; batas per action 5 MB, tapi LLM tidak butuh novel).
function textFromAdf(adf) {
  if (!adf) return '';
  if (typeof adf === 'string') return adf.slice(0, 2000);
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (node.type === 'text' && node.text) parts.push(node.text);
    (node.content || []).forEach(walk);
  };
  walk(adf);
  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 2000);
}
