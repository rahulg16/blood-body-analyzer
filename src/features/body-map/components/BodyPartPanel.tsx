/**
 * src/features/body-map/components/BodyPartPanel.tsx
 *
 * Details panel for the currently selected body system. Shows name, status,
 * plain-language summary, related markers, and previous/next tour buttons.
 * Two-way sync: part selection drives this panel; clicking related markers
 * (from MarkerCard) focuses the matching part in the 3D map.
 */

import { Card, Stack, Text, Badge, Group, Button } from '@mantine/core';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getBodySystem } from '../../../domain/body/bodySystems';
import type { BodySystemStatus } from '../../../types/body';
import type { MarkerAnalysis } from '../../../types/analysis';
import type { SystemAnalysis } from '../../../types/analysis';

const SYSTEM_STATUS_BADGE: Record<BodySystemStatus, string> = {
  good: 'teal',
  borderline: 'yellow',
  needs_attention: 'orange',
  concerning: 'red',
  no_data: 'gray',
};

interface BodyPartPanelProps {
  className?: string;
}

export function BodyPartPanel({ className }: BodyPartPanelProps) {
  const selectedPartId = useAnalyzerStore((state) => state.selectedPartId);
  const selectNextPart = useAnalyzerStore((state) => state.selectNextPart);
  const selectPrevPart = useAnalyzerStore((state) => state.selectPrevPart);
  const analysis = useAnalyzerStore((state) => state.analysis);
  const markers: MarkerAnalysis[] = analysis?.markers ?? [];
  const systems: SystemAnalysis[] = analysis?.systems ?? [];

  if (!selectedPartId) {
    return (
      <Card p="lg" radius="lg" withBorder className={className}>
        <Stack gap="sm" align="center">
          <Text size="sm" c="dimmed">
            Select a body system from the 3D map or a marker card to view its
            details here.
          </Text>
        </Stack>
      </Card>
    );
  }

  const system = getBodySystem(selectedPartId);
  const systemAnalysis = systems.find((s) => s.bodyPartId === selectedPartId);
  const systemStatus = systemAnalysis?.status ?? 'no_data';
  const relatedMarkers = markers.filter((m) =>
    m.relatedBodyParts?.includes(selectedPartId),
  );
  const summary =
    systemAnalysis?.summary ??
    `${system?.name ?? selectedPartId}: no marker data available for this system.`;
  const badgeColor = SYSTEM_STATUS_BADGE[systemStatus];

  return (
    <Card p="lg" radius="lg" withBorder className={className}>
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap">
          <Stack gap="xs">
            <Text fw={700}>{system?.name ?? selectedPartId}</Text>
            <Text size="sm" c="dimmed">{system?.description ?? ''}</Text>
          </Stack>
          <Badge color={badgeColor}>
            {systemStatus.replace(/_/g, ' ')}
          </Badge>
        </Group>

        <Text size="sm">{summary}</Text>

        <Text fw={600} size="sm" mt="md">
          Related markers ({relatedMarkers.length})
        </Text>
        {relatedMarkers.length === 0 ? (
          <Text size="sm" c="dimmed">No markers related to this part.</Text>
        ) : (
          <Stack gap="xs" style={{ maxHeight: 170, overflowY: 'auto' }}>
            {relatedMarkers.map((m) => (
              <Text
                key={m.markerId}
                size="sm"
                c="dimmed"
                style={{ lineHeight: 1.4 }}
              >
                • {m.name}
              </Text>
            ))}
          </Stack>
        )}

        <Group gap="xs" mt="md" wrap="wrap">
          <Button
            size="xs"
            onClick={selectPrevPart}
            leftSection={<ChevronLeft size={14} />}
          >
            Previous
          </Button>
          <Button size="xs" onClick={selectNextPart} rightSection={<ChevronRight size={14} />}>
            Next
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
