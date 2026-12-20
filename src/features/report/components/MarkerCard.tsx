import {
  Card,
  Stack,
  Badge,
  Text,
  Tooltip,
  Group,
  Accordion,
  AccordionItem,
  Alert,
} from '@mantine/core';
import { Info } from 'lucide-react';
import type { MarkerAnalysis } from '../../../types/analysis';
import type { BodyPartId } from '../../../types/body';
import { statusBadge } from './MarkerTooltip';

/**
 * Props for a marker card displaying one analyzed marker's result.
 */
export interface MarkerCardProps {
  marker: MarkerAnalysis;
  onSelect: (markerId: string) => void;
  selectedMarkerId?: string;
  onPartFocus?: (partId: BodyPartId | null) => void;
}

/**
 * Renders a single marker analysis card with value-vs-range, status badge,
 * meaning, what may mean, and suggestions.
 */
export function MarkerCard({
  marker,
  onSelect,
  selectedMarkerId,
  onPartFocus,
}: MarkerCardProps) {
  const { color, label: statusLabel } = statusBadge(marker.status);
  const isFlagged =
    marker.status === 'needs_attention' || marker.status === 'concerning';
  const isSelected = marker.markerId === selectedMarkerId;

  return (
    <Card
      p="lg"
      withBorder
      radius="lg"
      title={[marker.name, marker.valueLabel].filter(Boolean).join(' ')}
      style={{
        borderLeftColor:
          color === 'teal'
            ? '#62ccb8'
            : color === 'yellow'
              ? '#ffbb1c'
              : color === 'orange'
                ? '#ff6f6f'
                : '#7f8c8d',
        borderLeftWidth: 4,
        borderLeftStyle: 'solid',
        ...(isSelected
          ? { boxShadow: '0 0 0 3px rgba(46, 204, 113, 0.55)' }
          : {}),
      }}
      onClick={() => {
        onSelect(marker.markerId);
        onPartFocus?.(marker.relatedBodyParts?.[0] ?? null);
      }}
    >
      <Stack gap="xs" align="start">
        {/* Header: name + status badge */}
        <Group justify="space-between" align="center" wrap="wrap">
          <Stack gap="xs" align="start">
            <Text fw={700}>{marker.name}</Text>
            <Text size="sm" c="dimmed">
              {marker.shortMeaning}
            </Text>
          </Stack>
          <Badge color={color} radius="sm">
            {statusLabel}
          </Badge>
        </Group>

        {/* Value vs range */}
        <Group gap="sm" align="center" wrap="wrap">
          <Text size="sm" fw={600}>
            {marker.valueLabel}
          </Text>
          {marker.rangeLabel && marker.rangeLabel !== '—' && (
            <Text size="sm" c="dimmed">
              ref: {marker.rangeLabel}
            </Text>
          )}
          <Badge
            color={marker.rangeSource === 'pdf' ? 'teal' : 'slate'}
            size="xs"
            variant="light"
          >
            {marker.rangeSource === 'pdf' ? 'PDF range' : 'Standard range'}
          </Badge>
        </Group>

        {marker.direction !== undefined && marker.direction !== 'unknown' && (
          <Text size="xs" c="dimmed">
            Direction: {marker.direction}
          </Text>
        )}

        {/* Tooltip-triggered detail meaning */}
        <Tooltip
          style={{ maxWidth: 400 }}
          position="top"
          label={marker.detailMeaning}
        >
          <Group gap="xs" align="center">
            <Info size={14} />
            <Text size="sm" c="dimmed" component="span">
              What this marker means
            </Text>
          </Group>
        </Tooltip>

        {/* What may mean */}
        <Text size="sm" fw={600} mt="xs">
          What this may mean
        </Text>
        <Text size="sm" c="dimmed">
          {marker.whatMayMean}
        </Text>

        {/* Suggestions */}
        {marker.suggestions.length > 0 && (
          <Stack gap="xs" align="start" mt="xs">
            <Text size="sm" fw={600}>
              General suggestions
            </Text>
            {marker.suggestions.map((suggestion, i) => (
              <Text key={i} size="sm" c="dimmed" style={{ lineHeight: 1.5 }}>
                • {suggestion}
              </Text>
            ))}
          </Stack>
        )}

        {/* Related body systems + expandable detail */}
        <Accordion variant="separated" radius="sm" mt="xs">
          <AccordionItem value="detail">
            <Accordion.Control>
              <Text size="xs" fw={600} c="dimmed">
                Related body system
              </Text>
            </Accordion.Control>
            <Accordion.Panel>
              <Text size="sm" c="dimmed">
                {marker.relatedBodyParts.length > 0
                  ? marker.relatedBodyParts.join(', ')
                  : '—'}
              </Text>
            </Accordion.Panel>
          </AccordionItem>
        </Accordion>

        {isFlagged && (
          <Alert
            color="red"
            variant="light"
            radius="sm"
            mt="xs"
            icon={<Info size={16} />}
          >
            <Text size="sm">
              This result is flagged. Please discuss it with a qualified
              clinician. This app does not provide diagnosis.
            </Text>
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
