import React, { useState } from 'react';
import {
  Card,
  Stack,
  Badge,
  Text,
  Tooltip,
} from '@mantine/core';
import { getMarkerExplanation } from '@/domain/markers/markerExplanations';
import type { MarkerAnalysis } from '@/types/analysis';
import type { BodyPartId } from '@/types/body';
import { getSystemIdForMarker } from '@/domain/body/markerToSystemMap';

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
  const [isExpanded, setIsExpanded] = useState(false);
  const valueLabel = `${marker.value ?? '—'}${marker.unit || ''}`;
  const { color, label: statusLabel } = (() => {
    const mapping: Record<MarkerAnalysis['status'], { color: string; label: string }> = {
      good: { color: 'teal', label: 'good' },
      borderline: { color: 'yellow', label: 'borderline' },
      needs_attention: { color: 'orange', label: 'needs attention' },
      concerning: { color: 'red', label: 'concerning' },
      unknown: { color: 'slate', label: 'unknown' },
    };
    return mapping[marker.status] || mapping.unknown;
  })();
  const explanation = getMarkerExplanation(marker.markerId);
  const systemId = getSystemIdForMarker(marker.markerId);

  return (
    <Card
      sx={{ mb: 'lg' }}
      title={[
        marker.name,
        valueLabel,
        marker.status,
      ].filter(Boolean).join(' ')}
      subtitle={marker.rangeLabel || ''}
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
        <Badge
          color={color}
          radius="sm"
          style={{ mr: 'sm' }}
        >
          {statusLabel}
        </Badge>

        <Text size="sm" c="dimmed">
          Reference range: {marker.rangeLabel || '—'}
        </Text>

        <Tooltip
          style={{ maxWidth: 360 }}
          position="top"
          title={explanation.short}
        >
          <Text size="sm" c="dimmed">
            {explanation.long}
          </Text>
        </Tooltip>

        <Details>
          <Details.Summary>
            <Text size="sm" weight={500}>
              What may this mean?
            </Text>
          </Details.Summary>
          <Details.Content>
            <Text size="sm">
              <strong>High values:</strong> {explanation.whatHighMayMean}
            </Text>
            <Text size="sm">
              <strong>Low values:</strong> {explanation.whatLowMayMean}
            </Text>
          </Details.Content>
        </Details>

        <Details>
          <Details.Summary>
            <Text size="sm" weight={500}>
              Suggestions
            </Text>
          </Details.Summary>
          <Details.Content>
            {marker.suggestions.map((suggestion, i) => (
              <Text
                key={i}
                size="sm"
                c="dimmed"
                style={{ marginBottom: '4px' }}
              >
                • {suggestion}
              </Text>
            ))}
            {marker.suggestions.length === 0 && (
              <Text size="xs" c="dimmed">
                No specific suggestions.
              </Text>
            )}
          </Details.Content>
        </Details>

        {systemId && (
          <Text size="xs" c="dimmed">
            Related body system: {systemId}
          </Text>
        )}
      </Stack>
    </Card>
  );
}