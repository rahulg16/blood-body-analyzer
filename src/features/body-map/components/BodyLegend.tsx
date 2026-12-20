/**
 * src/features/body-map/components/BodyLegend.tsx
 *
 * Status legend for the body map. Every status is shown as a Mantine Badge
 * paired with a text label — status is never encoded by colour alone.
 */

import { Card, Stack, Text, Group, Badge } from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { BodyPartId, BodySystemStatus } from '../../../types/body';
import type { SystemAnalysis } from '../../../types/analysis';

const STATUS_LABELS: Record<
  BodySystemStatus,
  { color: string; label: string }
> = {
  good: { color: 'teal', label: 'Good' },
  borderline: { color: 'yellow', label: 'Borderline' },
  needs_attention: { color: 'orange', label: 'Needs attention' },
  concerning: { color: 'red', label: 'Concerning' },
  no_data: { color: 'gray', label: 'No data' },
};

interface BodyLegendProps {
  systems: SystemAnalysis[];
}

export function BodyLegend({ systems }: BodyLegendProps) {
  const selectedPartId = useAnalyzerStore((state) => state.selectedPartId);
  const statusByPart = new Map(
    systems.map((sys) => [sys.bodyPartId, sys.status] as [BodyPartId, BodySystemStatus]),
  );
  const allSystems = getAllBodySystems();

  return (
    <Card p="sm" radius="md" withBorder style={{ maxHeight: 420, overflowY: 'auto' }}>
      <Text fw={700} size="sm" mb="xs">
        Body system status
      </Text>
      <Stack gap="xs">
        {allSystems.map((sys) => {
          const status = statusByPart.get(sys.id) ?? 'no_data';
          const { color, label } = STATUS_LABELS[status];
          return (
            <Group key={sys.id} gap="xs" align="center">
              <Badge color={color} size="xs">
                {label}
              </Badge>
              <Text size="sm">{sys.name}</Text>
              <Text size="sm" c="dimmed">
                {label}
              </Text>
              {selectedPartId === sys.id && <Badge color="blue" size="xs">Selected</Badge>}
            </Group>
          );
        })}
      </Stack>
    </Card>
  );
}
