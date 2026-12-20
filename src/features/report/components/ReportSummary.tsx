import { Card, Stack, Badge, Text, Button } from '@mantine/core';
import type { AnalysisResult } from '../../../types/analysis';
import { DisclaimerBanner } from '../../../components/common/DisclaimerBanner';

/**
 * Summary banner showing overall analysis counts and plain-language overview.
 * Displays: "X good, Y need attention, Z concerning" + overall summary text.
 */
export interface ReportSummaryProps {
  analysis: AnalysisResult | null;
  onNewAnalysis: () => void;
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
        `${borderline} ${borderline === 1 ? 'value' : 'values'} slightly outside normal range`
      );
    }
    if (needsAttention > 0) {
      parts.push(
        `${needsAttention} ${needsAttention === 1 ? 'value' : 'values'} need attention`
      );
    }
    if (concerning > 0) {
      parts.push(
        `${concerning} ${concerning === 1 ? 'value' : 'values'} need concern`
      );
    }

    overview = parts.length > 0 ? parts.join(', ') + '.' : 'No results to display.';
  }

  return (
    <Card p="lg" withBorder radius="lg" style={{ marginBottom: 24 }}>
      <Stack gap="sm">
        {/* Status badge with counts */}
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
          style={{ marginRight: 8, float: 'right' }}
        >
          {statusColor}: {counts[statusColor as keyof typeof counts]}
        </Badge>

        {/* Count badges inline */}
        <Stack gap="sm" style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap' }}>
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
        </Stack>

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

        {/* Action button */}
        <Button
          variant="light"
          style={{ marginTop: 12, float: 'right' }}
          onClick={onNewAnalysis}
        >
          New analysis
        </Button>

        <DisclaimerBanner />
      </Stack>
    </Card>
  );
}
