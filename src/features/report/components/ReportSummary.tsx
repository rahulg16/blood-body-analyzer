import { Card, Stack, Badge, Text, Button, Group, Alert } from '@mantine/core';
import { Info } from 'lucide-react';
import type { AnalysisResult } from '../../../types/analysis';
import { DisclaimerBanner } from '../../../components/common/DisclaimerBanner';

/**
 * Summary banner showing overall analysis counts and plain-language overview.
 * Displays: "X good, Y need attention, Z concerning" + overall summary text.
 */
export interface ReportSummaryProps {
  analysis: AnalysisResult | null;
  onNewAnalysis: () => void;
  onBackToReview: () => void;
}

/**
 * Computes badge counts for the summary.
 */
function useSummaryCounts(analysis: AnalysisResult | null) {
  if (!analysis) {
    return { good: 0, borderline: 0, needsAttention: 0, concerning: 0, unknown: 0 };
  }
  return analysis.counts;
}

/**
 * Gets the primary status color key for the summary badge.
 */
function summaryStatusColor(
  counts: ReturnType<typeof useSummaryCounts>
): 'good' | 'borderline' | 'needs_attention' | 'concerning' {
  if (counts.concerning > 0) return 'concerning';
  if (counts.needsAttention > 0) return 'needs_attention';
  if (counts.borderline > 0) return 'borderline';
  return 'good';
}

/** Renders the summary banner. */
export function ReportSummary({
  analysis,
  onNewAnalysis,
  onBackToReview,
}: ReportSummaryProps) {
  const counts = useSummaryCounts(analysis);
  const total =
    counts.good +
    counts.borderline +
    counts.needsAttention +
    counts.concerning +
    counts.unknown;
  const statusColor = summaryStatusColor(counts);

  // Plain-language overview sentence
  let overview: string;
  if (!analysis) {
    overview = 'No analysis has been run yet.';
  } else if (total === 0) {
    overview = 'No markers found in the report.';
  } else {
    const good = counts.good;
    const needsAttention = counts.needsAttention;
    const concerning = counts.concerning;
    const borderline = counts.borderline;

    const parts: string[] = [];
    if (good > 0) {
      parts.push(
        `${good} ${good === 1 ? 'value' : 'values'} within normal range`
      );
    }
    if (borderline > 0) {
      parts.push(
        `${borderline} ${borderline === 1 ? 'value' : 'values'} close to range edge`
      );
    }
    if (needsAttention > 0) {
      parts.push(
        `${needsAttention} ${needsAttention === 1 ? 'value' : 'values'} outside normal range`
      );
    }
    if (concerning > 0) {
      parts.push(
        `${concerning} ${concerning === 1 ? 'value' : 'values'} significantly outside range`
      );
    }

    overview = parts.length > 0 ? parts.join(', ') + '.' : 'No results to display.';
  }

  const flagged = counts.needsAttention > 0 || counts.concerning > 0;

  return (
    <Card p="lg" withBorder radius="lg" style={{ marginBottom: 24 }}>
      <Stack gap="sm">
        {/* Status badge + counts row */}
        <Group justify="space-between" align="center" wrap="wrap">
          <Badge
            color={
              statusColor === 'good'
                ? 'teal'
                : statusColor === 'borderline'
                  ? 'yellow'
                  : statusColor === 'needs_attention'
                    ? 'orange'
                    : 'red'
            }
            radius="sm"
          >
            {statusColor}: {counts[statusColor as keyof typeof counts]}
          </Badge>
          <Group gap="xs" wrap="wrap">
            <Badge color="teal" radius="sm" variant="light">
              {counts.good} good
            </Badge>
            <Badge color="yellow" radius="sm" variant="light">
              {counts.borderline} borderline
            </Badge>
            <Badge color="orange" radius="sm" variant="light">
              {counts.needsAttention} needs attention
            </Badge>
            <Badge color="red" radius="sm" variant="light">
              {counts.concerning} concerning
            </Badge>
            <Badge color="slate" radius="sm" variant="light">
              {counts.unknown} unknown
            </Badge>
          </Group>
        </Group>

        {/* Plain-language overview */}
        <Text size="sm" c="dimmed" style={{ marginTop: 8 }}>
          {overview}
        </Text>

        {/* Overall text from analysis */}
        {analysis && analysis.overallText && (
          <Text size="sm" c="dimmed" style={{ marginTop: 8, fontStyle: 'italic' }}>
            {analysis.overallText}
          </Text>
        )}

        {/* Flagged notice */}
        {flagged && (
          <Alert
            color="red"
            variant="light"
            radius="sm"
            mt="md"
            icon={<Info size={16} />}
          >
            <Text size="sm">
              Some results need attention. Please discuss them with a qualified
              clinician. This app provides educational information only — not
              diagnosis or medical advice.
            </Text>
          </Alert>
        )}

        {/* Action buttons */}
        <Group justify="space-between" align="center" mt="xl" wrap="wrap">
          <Button variant="outline" onClick={onBackToReview}>
            Back to review
          </Button>
          <Button variant="teal" onClick={onNewAnalysis}>
            New analysis
          </Button>
        </Group>

        <DisclaimerBanner />
      </Stack>
    </Card>
  );
}
