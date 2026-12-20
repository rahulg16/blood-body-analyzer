/**
 * src/features/history/components/ReportHistoryItem.tsx
 *
 * Single saved report entry. Renders as a Mantine Card with date, name,
 * overall status badge, and open/delete actions.
 */

import { Badge, Button, Group, Stack, Text, Card } from '@mantine/core';
import { Delete, Play } from 'lucide-react';
import type { SavedAnalysis } from '../../../types/analysis';
import { formatDate } from '../../../lib/format';

type ReportHistoryItemProps = {
  record: SavedAnalysis;
  onOpen: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

function overallStatus(counts: SavedAnalysis['analysis']['counts']) {
  if (counts.concerning > 0) return { label: 'Concerning', color: 'red' as const };
  if (counts.needsAttention > 0) return { label: 'Needs attention', color: 'orange' as const };
  if (counts.borderline > 0) return { label: 'Borderline', color: 'yellow' as const };
  if (counts.good > 0) return { label: 'Good', color: 'teal' as const };
  return { label: 'Unknown', color: 'slate' as const };
}

export function ReportHistoryItem({
  record,
  onOpen,
  onDelete,
}: ReportHistoryItemProps) {
  const status = overallStatus(record.analysis.counts);
  const markerCount = record.analysis.markers.length;
  const name = record.profile.name || 'Unnamed report';
  const source = record.reportMeta.fileName || record.reportMeta.source;

  return (
    <Card p="md" withBorder>
      <Group justify="space-between" mb="md">
        <Text fw={700} lineClamp={1}>
          {name}
        </Text>
        <Badge color={status.color} size="xs">
          {status.label}
        </Badge>
      </Group>

      <Text size="sm" c="dimmed">
        {formatDate(record.createdAt)} &middot; {source}
      </Text>

      <Stack gap="xs" mt="md">
        <Group justify="space-between" align="center">
          <Text size="sm" c="dimmed">
            {markerCount} marker{markerCount !== 1 ? 's' : ''} analysed
          </Text>
          <Badge color="slate" size="xs">
            {record.markers.length} markers
          </Badge>
        </Group>

        <Group justify="right" gap="xs" mt="md">
          <Button
            variant="outline"
            size="xs"
            leftSection={<Play size={14} />}
            onClick={() => void onOpen(record.id)}
          >
            Open
          </Button>
          <Button
            variant="outline"
            color="red"
            size="xs"
            leftSection={<Delete size={14} />}
            onClick={() => void onDelete(record.id)}
          >
            Delete
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
