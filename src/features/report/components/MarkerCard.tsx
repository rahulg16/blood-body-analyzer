import { Card, Stack, Badge, Text, Tooltip } from '@mantine/core';
import type { MarkerAnalysis } from '../../../types/analysis';
import type { BodyPartId } from '../../../types/body';

/**
 * Props for a marker card displaying one analyzed marker's result.
 */
export interface MarkerCardProps {
  marker: MarkerAnalysis;
  onSelect: (markerId: string) => void;
  onPartFocus?: (partId: BodyPartId) => void;
}

/**
 * Renders a single marker analysis card with value-vs-range, status badge,
 * meaning, and suggestions.
 */
export function MarkerCard({
  marker,
  onSelect,
  onPartFocus,
}: MarkerCardProps) {
  const valueLabel = marker.valueLabel;
  const { color, label: statusLabel } = (() => {
    const mapping: Record<
      MarkerAnalysis['status'],
      { color: string; label: string }
    > = {
      good: { color: 'teal', label: 'good' },
      borderline: { color: 'yellow', label: 'borderline' },
      needs_attention: { color: 'orange', label: 'needs attention' },
      concerning: { color: 'red', label: 'concerning' },
      unknown: { color: 'slate', label: 'unknown' },
    };
    return mapping[marker.status] || mapping.unknown;
  })();

  return (
    <Card
      p="lg"
      withBorder
      radius="lg"
      title={[marker.name, valueLabel, marker.status]
        .filter(Boolean)
        .join(' ')}
      style={{
        borderLeftColor:
          color === 'teal'
            ? '#62ccb8'
            : color === 'yellow'
              ? '#ffbb1c'
              : color === 'orange'
                ? '#ff6f6f'
                : '#7f8c8d',
      }}
      onClick={() => {
        onSelect(marker.markerId);
        onPartFocus?.(marker.relatedBodyParts?.[0] as BodyPartId);
      }}
    >
      <Stack gap="xs" align="start">
        <Badge color={color} radius="sm" style={{ marginRight: 'sm' }}>
          {statusLabel}
        </Badge>

        <Text size="sm" c="dimmed">
          Reference range: {marker.rangeLabel || '—'}
        </Text>

        <Tooltip
          style={{ maxWidth: 360 }}
          position="top"
          label={marker.shortMeaning || marker.name}
        >
          <Text size="sm" c="dimmed">
            {marker.detailMeaning || marker.shortMeaning}
          </Text>
        </Tooltip>

        {marker.suggestions.length > 0 && (
          <Stack gap="xs" align="start">
            <Text size="sm" fw={500}>
              Suggestions
            </Text>
            {marker.suggestions.map((suggestion: string, i: number) => (
              <Text
                key={i}
                size="sm"
                c="dimmed"
                style={{ marginBottom: 4 }}
              >
                • {suggestion}
              </Text>
            ))}
          </Stack>
        )}

        {marker.relatedBodyParts.length > 0 && (
          <Text size="xs" c="dimmed">
            Related body system: {marker.relatedBodyParts.join(', ')}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
