# TriageLens for Jira — Codegeist 2026

**TriageLens** triages a Jira issue in one glance: a one-paragraph summary, an
AI triage note, a suggested priority with its reason, suggested labels, the
best assignee from real ownership history and current workload, and related
Confluence docs — in an issue panel and through a Rovo agent in chat.

- **Category:** Apps for Software Teams
- **Bonus targets:** Best Agents, Best apps with Teamwork Graph integration,
  Best app with Atlassian MCP
- **Status:** panel and Rovo agent verified working (13 Dec 2026); deployed to
  development and production.

## How it works

- **Issue panel** (`jira:issuePanel`, UI Kit): opening an issue shows the
  TriageLens brief. Priority comes from a transparent heuristic (impact
  keywords, feature-request detection, precedent majority). Labels and the
  assignee suggestion come from similar past issues in the same project.
  Related docs come from the Teamwork Graph (persisted Cypher query), with a
  Confluence CQL search fallback. The AI note is drafted via OpenRouter and is
  advisory only; the brief still renders if that call fails.
- **Rovo agent** (`rovo:agent` + four read-only `action` modules +
  `rovo:skill` playbook): ask "Triage TRI-1" in Rovo chat and get the same
  brief with reasoning and a confidence level. The same actions are exposed
  as MCP tools via `rovo:mcp`.
- **One write path:** the agent never modifies issues. The only write is the
  panel's **Apply suggestions** button, clicked by a human, which sets the
  suggested priority, labels, and assignee.

## Notes for judges

- Install the app on **both Jira and Confluence** on your site; related-docs
  search returns 403 otherwise.
- Rovo Chat is not available on Cloud Developer Bundle sites; use a Forge
  demo site (`forge site provision`, then `forge install --demo-site`) to try
  the agent.
- The AI note needs an `OPENROUTER_API_KEY` Forge variable
  (`forge variables set --encrypt OPENROUTER_API_KEY <key>`); without it the
  brief still shows, minus the note.
- Seed a few labelled, assigned precedent issues and a Confluence page that
  mentions your issue keywords, so labels, assignee, and docs suggestions
  have something to work with.

## Privacy and terms

See [PRIVACY.md](PRIVACY.md) and [TERMS.md](TERMS.md).
