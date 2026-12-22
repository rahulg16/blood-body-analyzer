/**
 * src/features/body-map/components/BodyLegend.tsx
 *
 * Status legend for the body map. Every status is shown as a Mantine Badge
 * paired with a text label — status is never encoded by colour alone.
 *
 * Uses STATUS_VISUALS tokens from the model (text label + badge color + hex),
 * ensuring status is never communicated by colour alone.
 */

import { Card, Stack, Text, Group, Badge } from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { BodyPartId, BodySystemStatus } from '../../../types/body';
import type { SystemAnalysis } from '../../../types/analysis';
import { STATUS_VISUALS } from '../model/statusVisuals';

interface BodyLegendProps {
  systems: SystemAnalysis[];
}

export function BodyLegend({ systems }: BodyLegendProps) {
  const selectedPartId = useAnalyzerStore((state) => state.selectedPartId);
  const allSystems = getAllBodySystems();

  return (
    <Card p="sm" radius="md" withBorder style={{ maxHeight: 420, overflowY: 'auto' }}>
      <Text fw={700} size="sm" mb="xs">
        Body system status
      </Text>
      <Stack gap="xs">
        {allSystems.map((sys) => {
          const status = systems.find((s) => s.bodyPartId === sys.id)?.status ?? 'no_data';
          const token = STATUS_VISUALS[status];
          return (
            <Group key={sys.id} gap="xs" align="center">
              <Badge color={token.badgeColor} size="xs">
                {token.label}
              </Badge>
              <Text size="sm">{sys.name}</Text>
              <Text size="sm" c="dimmed">
                {token.label}
              </Text>
              {selectedPartId === sys.id && <Badge color="blue" size="xs">Selected</Badge>}
            </Group>
          );
        })}
      </Stack>
    </Card>
  );
}