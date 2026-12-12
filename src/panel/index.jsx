// TriageLens issue panel — UI Kit (render: native).
// Menampilkan brief triase untuk issue yang sedang dibuka + tombol Apply.
// invoke() memanggil function module `triage-resolver` dari manifest.yml.
import ForgeReconciler, { Text, Heading, Button, Box, Link, SectionMessage, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';
import React, { useState, useEffect } from 'react';

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!issueKey) {
      setLoading(false);
      return;
    }
    invoke('triage-resolver', { issueKey })
      .then((result) => {
        if (result?.error) setError(result.error);
        else setBrief(result);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e?.message || e));
        setLoading(false);
      });
  }, [issueKey]);

  const applyAll = async () => {
    if (!brief) return;
    setApplied(null);
    const changes = {};
    if (brief.suggestedPriority) changes.priority = brief.suggestedPriority.jiraPriority;
    if (brief.suggestedLabels?.length) changes.labels = brief.suggestedLabels;
    if (brief.suggestedAssignee?.accountId) changes.assigneeAccountId = brief.suggestedAssignee.accountId;
    const result = await invoke('triage-resolver', { action: 'applyTriage', issueKey, changes });
    setApplied(result?.ok ? `Applied: ${(result.applied || []).join(', ')}` : `Apply failed: ${result?.error || 'unknown error'}`);
  };

  if (loading) return <Text>Loading triage brief…</Text>;
  if (!issueKey) return <Text>Open this panel from a Jira issue to see its triage brief.</Text>;
  if (error) return <SectionMessage title="TriageLens could not read this issue" appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!brief) return <Text>No triage brief available.</Text>;

  return (
    <Box>
      <Heading as="h3">TriageLens brief — {brief.issueKey}</Heading>
      <Text>{brief.summary}</Text>

      {brief.aiNote && (
        <Box>
          <Heading as="h4">AI triage note (OpenRouter)</Heading>
          <Text>{brief.aiNote}</Text>
        </Box>
      )}

      <Heading as="h4">Suggested priority: {brief.suggestedPriority?.level} ({brief.suggestedPriority?.jiraPriority})</Heading>
      <Text>{brief.suggestedPriority?.reason}</Text>

      {brief.suggestedLabels?.length > 0 && (
        <Box>
          <Heading as="h4">Suggested labels</Heading>
          <Text>{brief.suggestedLabels.join(', ')}</Text>
        </Box>
      )}

      {brief.suggestedAssignee && (
        <Box>
          <Heading as="h4">Suggested assignee: {brief.suggestedAssignee.displayName}</Heading>
          <Text>
            Owned {brief.suggestedAssignee.count} similar issue(s)
            {brief.suggestedAssignee.currentOpenItems != null
              ? `, currently holding ${brief.suggestedAssignee.currentOpenItems} open item(s).`
              : '. Workload unknown.'}
          </Text>
        </Box>
      )}

      {brief.docs?.length > 0 && (
        <Box>
          <Heading as="h4">Related docs</Heading>
          {brief.docs.map((d) => (
            <Text key={d.title}>• {d.url ? <Link href={d.url}>{d.title}</Link> : d.title}</Text>
          ))}
        </Box>
      )}

      {brief.warnings?.map((w) => (
        <SectionMessage key={w} title="Note" appearance="warning"><Text>{w}</Text></SectionMessage>
      ))}

      <Button appearance="primary" onClick={applyAll}>Apply suggestions to this issue</Button>
      {applied && <Text>{applied}</Text>}
      <Text>For the full reasoning, ask the TriageLens Agent in Rovo chat.</Text>
    </Box>
  );
};

ForgeReconciler.render(<App />);
