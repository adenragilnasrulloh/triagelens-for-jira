# TriageLens for Jira — Privacy Policy

Last updated: 13 December 2026

TriageLens for Jira ("the app") is a Forge app built for the Atlassian Codegeist 2026 hackathon by Takt Asahina.

## What the app accesses
When you open the TriageLens panel on a Jira issue or ask the TriageLens Agent in Rovo chat, the app reads, through Atlassian Forge APIs and only within your Atlassian site:
- the issue you are viewing (summary, description, status, priority, labels, components, assignee, reporter, project);
- similar issues in the same project, used as triage precedent;
- Confluence pages related to the issue, via the Teamwork Graph and Confluence search.

## What the app writes
The app changes an issue only when you click "Apply suggestions to this issue" in the panel. Applying sets the suggested priority, labels, and assignee on that issue. The Rovo agent actions are read-only and never modify issues.

## External processing
To draft the short AI triage note shown in the panel, the app sends the issue summary and description to OpenRouter (openrouter.ai), which routes it to a third-party language model. No other data is sent outside Atlassian. If that call fails, the panel still works without the note.

## Storage and retention
The app does not store your data outside Atlassian and keeps no database of its own. Nothing is sold or shared for advertising.

## Contact
Questions: takt9748@gmail.com
