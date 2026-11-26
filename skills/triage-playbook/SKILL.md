---
name: triage-playbook
description: "Triage a Jira issue end-to-end: gather issue context, find precedent work and related docs, suggest priority, labels and assignee, then present a one-paragraph summary with a context brief. Use when the user asks to triage an issue, find who should own it, or find the docs behind it."
allowed-tools: get-issue-context find-related-docs suggest-assignee find-related-work
---

# Triage playbook

Use this skill whenever the user asks to triage a Jira issue. Run the actions
in this order. All actions are read-only.

## Step 1 — Get the issue
Call `get-issue-context` with the issue key. If the key is missing, ask the
user for it first — never guess a key.

## Step 2 — Find precedent
Call `find-related-work` with the same issue key. Precedent issues (same
project, components, or labels) tell you how similar work was prioritized
and who owned it. Note the 2–3 most relevant ones.

## Step 3 — Find the docs
Call `find-related-docs` with the issue key. Keep at most 3 pages: prefer
pages whose title matches the issue's component or keywords, and pages
owned by the team that owns the component.

## Step 4 — Suggest the assignee
Call `suggest-assignee` with the issue key. Prefer the person who owned the
most similar past issues AND has the lightest current workload. If the two
signals disagree, say so and pick the owner of the closest precedent, noting
the workload caveat.

## Step 5 — Compose the answer
Use the fixed triage format from the agent prompt. Decide priority with the
rubric in `references/triage-rubric.md`:
- P0: production down / data loss / security incident, or blocks a release.
- P1: major feature broken for many users, workaround painful.
- P2: real bug or feature gap with a viable workaround.
- P3: polish, nice-to-have, or unclear impact.

Labels: reuse labels already present on precedent issues when they fit;
never invent a new label taxonomy.

## Error handling
- If any action returns an error or empty result, say which source is
  missing (e.g. "Teamwork Graph returned no related docs") and continue
  with the remaining sources. Never fill the gap with invented data.
- If the graph returns a `DataFetchingException` (HTTP 200 with an errors
  array), treat that source as unread and say so.
- If every source is empty, say the issue cannot be triaged from context
  and ask the user for more detail.
