/**
 * src/features/history/components/SavedReportsList.tsx
 *
 * History list UI. Mobile renders stacked cards; desktop renders a card grid.
 * Provides open/delete per record and a "Clear my data" confirmation modal.
 * Consumes store state/actions directly.
 */

import { useModals } from '@mantine/modals';
import { Button, Group, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { Delete, History, RefreshCw } from 'lucide-react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { EmptyState } from '../../../components/common/EmptyState';
import { ReportHistoryItem } from './ReportHistoryItem';

export function SavedReportsList({ onClose }: { onClose?: () => void }) {
  const history = useAnalyzerStore((state) => state.history);
  const openSavedAnalysis = useAnalyzerStore((state) => state.openSavedAnalysis);
  const deleteSavedAnalysis = useAnalyzerStore((state) => state.deleteSavedAnalysis);
  const clearHistory = useAnalyzerStore((state) => state.clearHistory);
  const isMobile = useMediaQuery('(max-width: 767px)') ?? false;

  const modal = useModals();

  const handleClearData = async () => {
    modal.closeAll();
    try {
      await clearHistory();
      if (onClose) onClose();
    } catch {
      // Storage errors surface via notifications elsewhere; UI stays consistent.
    }
  };

  if (history.length === 0) {
    return (
      <EmptyState
        icon={<History size={48} />}
        title="No saved reports yet"
        description=
          "Your analysed reports will appear here after you confirm & analyse a blood report. All data stays on this device — raw PDFs are never saved."
        actionLabel={onClose ? 'Close' : undefined}
        onAction={onClose}
      />
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap">
        <Text fw={700}>Saved reports ({history.length})</Text>
        <Group gap="xs">
          <Button
            variant="outline"
            size="xs"
            leftSection={<RefreshCw size={14} />}
            onClick={() => {
              // History is reloaded from store via loadHistory when needed.
            }}
          >
            Refresh
          </Button>
          <Button
            variant="light"
            color="red"
            size="xs"
            leftSection={<Delete size={14} />}
            onClick={() => {
              modal.openModal({
                title: 'Clear my data',
                children: (
                  <Stack gap="sm">
                    <Text size="sm">
                      This will delete all saved reports from this device. This
                      cannot be undone.
                    </Text>
                    <Group justify="right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => modal.closeAll()}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="filled"
                        color="red"
                        size="xs"
                        onClick={handleClearData}
                      >
                        Clear all
                      </Button>
                    </Group>
                  </Stack>
                ),
              });
            }}
          >
            Clear my data
          </Button>
        </Group>
      </Group>

      {isMobile ? (
        // Mobile: stacked full-width cards
        <Stack gap="sm">
          {history.map((record) => (
            <ReportHistoryItem
              key={record.id}
              record={record}
              onOpen={openSavedAnalysis}
              onDelete={deleteSavedAnalysis}
            />
          ))}
        </Stack>
      ) : (
        // Desktop: card grid
        <Group wrap="wrap" gap="md">
          {history.map((record) => (
            <ReportHistoryItem
              key={record.id}
              record={record}
              onOpen={openSavedAnalysis}
              onDelete={deleteSavedAnalysis}
            />
          ))}
        </Group>
      )}
    </Stack>
  );
}
