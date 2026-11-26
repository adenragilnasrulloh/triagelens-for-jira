// Catatan triase AI — satu request OpenRouter yang jalan end-to-end.
// Memakai konteks issue + preseden yang sudah dibaca resolver, lalu meminta
// model menulis ringkasan satu paragraf + saran prioritas/label singkat.
// Hasilnya murni saran yang ditampilkan di panel; tidak menulis apa pun ke
// Jira (Apply tetap memakai heuristik transparan di resolver.js).
import { chatCompletion } from './client.js';

export async function draftTriageNote(issue, precedent = []) {
  const precedentText = precedent
    .slice(0, 5)
    .map((p) => `- ${p.key || ''} "${p.summary || ''}" (priority: ${p.priority || '?'}, labels: ${(p.labels || []).join(', ') || '-'})`)
    .join('\n');

  const messages = [
    {
      role: 'system',
      content:
        'You are a Jira triage assistant. Be brief and concrete. Never invent facts that are not in the issue text or the precedent list.',
    },
    {
      role: 'user',
      content: [
        'Triage this Jira issue.',
        '',
        `Summary: ${issue.summary || '(none)'}`,
        `Description: ${(issue.description || '(none)').slice(0, 1500)}`,
        `Current priority: ${issue.priority || '(none)'}`,
        `Current labels: ${(issue.labels || []).join(', ') || '(none)'}`,
        '',
        precedentText ? `Similar past issues:\n${precedentText}` : 'No similar past issues found.',
        '',
        'Reply in plain text, exactly this shape:',
        'Summary: <one paragraph>',
        'Priority: <Highest|High|Medium|Low|Lowest> — <one short reason>',
        'Labels: <up to 3 labels, comma separated, or "none">',
      ].join('\n'),
    },
  ];

  const result = await chatCompletion(messages);
  if (result.error) return { error: result.error };
  return { note: result.content, model: result.model };
}
