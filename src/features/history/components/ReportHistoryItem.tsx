/**
 * src/features/history/components/ReportHistoryItem.tsx
 *
 * Single saved report entry. Renders as a Mantine Card with date, name,
 * overall status badge, and open/delete actions.
 */

import { Badge, Button, Card, Group, Stack, Text } from '@mantine/core';
import { Eye, Trash2 } from 'lucide-react';
import type { SavedAnalysis } from '../../../types/analysis';
import { formatDate } from '../../../lib/format';

type ReportHistoryItemProps = {
  record: SavedAnalysis;
  onOpen: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  busy?: boolean;
  busyAction?: 'open' | 'delete' | null;
};

function overallStatus(counts: SavedAnalysis['analysis']['counts']) {
  if (counts.concerning > 0) return { label: 'Concerning', color: 'red' as const };
  if (counts.needsAttention > 0) return { label: 'Needs attention', color: 'orange' as const };
  if (counts.borderline > 0) return { label: 'Borderline', color: 'yellow' as const };
  if (counts.good > 0) return { label: 'Good', color: 'teal' as const };
  return { label: 'Unknown', color: 'gray' as const };
}

export function ReportHistoryItem({
  record,
  onOpen,
  onDelete,
  busy = false,
  busyAction = null,
}: ReportHistoryItemProps) {
  const status = overallStatus(record.analysis.counts);
  const markerCount = record.analysis.markers.length;
  const name = record.profile.name?.trim() || 'Unnamed report';
  const source = record.reportMeta.fileName || record.reportMeta.source;

  return (
    <Card p="md" withBorder radius="md" style={{ minWidth: 280, flex: '1 1 280px' }}>
      <Group justify="space-between" mb="sm" align="flex-start" wrap="nowrap">
        <Text fw={700} lineClamp={1} style={{ minWidth: 0 }}>
          {name}
        </Text>
        <Badge color={status.color} size="sm" variant="light">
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
          <Badge color="gray" size="xs" variant="outline">
            {record.reportMeta.source.toUpperCase()}
          </Badge>
        </Group>

        <Group justify="flex-end" gap="xs" mt="sm" wrap="wrap">
          <Button
            variant="light"
            size="xs"
            leftSection={<Eye size={14} />}
            onClick={() => void onOpen(record.id)}
            loading={busyAction === 'open'}
            disabled={busy && busyAction !== 'open'}
          >
            Open
          </Button>
          <Button
            variant="subtle"
            color="red"
            size="xs"
            leftSection={<Trash2 size={14} />}
            onClick={() => void onDelete(record.id)}
            loading={busyAction === 'delete'}
            disabled={busy && busyAction !== 'delete'}
          >
            Delete
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
