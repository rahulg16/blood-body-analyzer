import { Card, Stack, Text, Group, Badge, Alert } from '@mantine/core';
import { Info } from 'lucide-react';
import type { MarkerAnalysis } from '../../../types/analysis';

/**
 * RecommendationList aggregates and deduplicates suggestions from marker
 * analyses, grouped by body system where applicable.
 *
 * Pure presentational component: renders Mantine cards/alerts only.
 */
export interface RecommendationListProps {
  analyses: MarkerAnalysis[];
  className?: string;
}

/** Deduplicate suggestions while preserving order. */
function uniqueSuggestions(suggestions: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of suggestions) {
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

export function RecommendationList({
  analyses,
  className,
}: RecommendationListProps) {
  const flagged = analyses.filter(
    (a) => a.status === 'needs_attention' || a.status === 'concerning'
  );
  const good = analyses.filter((a) => a.status === 'good');

  // Collect all suggestions from flagged markers first, then good ones.
  const flaggedSuggestions = uniqueSuggestions(
    flagged.flatMap((a) => a.suggestions)
  );
  const goodSuggestions = uniqueSuggestions(
    good.flatMap((a) => a.suggestions)
  );

  const concerningCount = analyses.filter((a) => a.status === 'concerning').length;
  const needsAttentionCount = analyses.filter(
    (a) => a.status === 'needs_attention'
  ).length;

  return (
    <Stack gap="md" className={className}>
      {/* Concerning / needs-attention callout */}
      {concerningCount > 0 || needsAttentionCount > 0 ? (
        <Card p="lg" withBorder radius="lg" style={{ borderLeftColor: '#ff6f6f', borderLeftWidth: 4, borderLeftStyle: 'solid' }}>
          <Stack gap="sm">
            <Group align="center" gap="xs">
              <Badge color="red">Needs attention</Badge>
              <Text fw={700}>
                {concerningCount > 0
                  ? `${concerningCount} significantly out of range`
                  : ''}
                {concerningCount > 0 && needsAttentionCount > 0 ? ' • ' : ''}
                {needsAttentionCount > 0
                  ? `${needsAttentionCount} outside normal range`
                  : ''}
              </Text>
            </Group>
            <Text size="sm" c="dimmed">
              Discuss flagged results with a qualified clinician. This app does
              not provide diagnosis or medication advice.
            </Text>
            <Alert color="red" variant="light" radius="sm" mt="sm" icon={<Info size={16} />}>
              <Text size="sm">
                If you have symptoms (pain, fatigue, dizziness, shortness of
                breath, or anything worrying), seek medical care promptly rather
                than waiting for a routine visit.
              </Text>
            </Alert>
          </Stack>
        </Card>
      ) : null}

      {/* Suggestions from flagged markers */}
      {flaggedSuggestions.length > 0 ? (
        <Card p="lg" withBorder radius="lg">
          <Stack gap="sm">
            <Text fw={700}>Suggested next steps</Text>
            <Text size="sm" c="dimmed">
              These are general wellness suggestions — not medical advice. Talk
              with your clinician before making changes.
            </Text>
            <Stack gap="xs" align="start" mt="sm">
              {flaggedSuggestions.map((s, i) => (
                <Text key={i} size="sm" c="dimmed" style={{ lineHeight: 1.6 }}>
                  • {s}
                </Text>
              ))}
            </Stack>
          </Stack>
        </Card>
      ) : null}

      {/* Good-range reinforcement */}
      {good.length > 0 && flaggedSuggestions.length === 0 ? (
        <Card p="lg" withBorder radius="lg" style={{ borderLeftColor: '#62ccb8', borderLeftWidth: 4, borderLeftStyle: 'solid' }}>
          <Stack gap="sm">
            <Group align="center" gap="xs">
              <Badge color="teal">All clear</Badge>
              <Text fw={700}>All reviewed values are within normal range</Text>
            </Group>
            <Text size="sm" c="dimmed">
              Keep up your current habits — balanced meals, regular activity,
              adequate sleep, and staying hydrated support healthy results.
            </Text>
          </Stack>
        </Card>
      ) : null}

      {/* Good-range suggestions */}
      {goodSuggestions.length > 0 && flaggedSuggestions.length > 0 ? (
        <Card p="lg" withBorder radius="lg" mt="md">
          <Stack gap="sm">
            <Text fw={700}>General wellness habits</Text>
            <Text size="sm" c="dimmed">
              Safe habits that support overall health, regardless of results:
            </Text>
            <Stack gap="xs" align="start" mt="sm">
              {goodSuggestions.map((s, i) => (
                <Text key={i} size="sm" c="dimmed" style={{ lineHeight: 1.6 }}>
                  • {s}
                </Text>
              ))}
            </Stack>
          </Stack>
        </Card>
      ) : null}
    </Stack>
  );
}
