/**
 * src/features/history/components/SavedReportsList.tsx
 *
 * History list UI. Mobile renders stacked cards; desktop renders a card grid.
 * Provides open/delete per record and a "Clear my data" confirmation modal.
 * Consumes store state/actions directly.
 */

import { useEffect, useState } from 'react';
import { useModals } from '@mantine/modals';
import { Button, Group, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { Delete, History, RefreshCw } from 'lucide-react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/common/ErrorState';
import { LoadingState } from '../../../components/common/LoadingState';
import { ReportHistoryItem } from './ReportHistoryItem';

export function SavedReportsList({ onClose }: { onClose?: () => void }) {
  const history = useAnalyzerStore((state) => state.history);
  const activeReportId = useAnalyzerStore((state) => state.activeReportId);
  const openSavedAnalysis = useAnalyzerStore((state) => state.openSavedAnalysis);
  const deleteSavedAnalysis = useAnalyzerStore((state) => state.deleteSavedAnalysis);
  const clearHistory = useAnalyzerStore((state) => state.clearHistory);
  const loadHistory = useAnalyzerStore((state) => state.loadHistory);
  const resetFlow = useAnalyzerStore((state) => state.resetFlow);
  const isMobile = useMediaQuery('(max-width: 767px)') ?? false;

  const modal = useModals();
  const [busyAction, setBusyAction] = useState<'refresh' | 'clear' | string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  const handleRefresh = async () => {
    setActionError(null);
    setBusyAction('refresh');
    try {
      await loadHistory();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load saved reports.';
      setActionError(message);
    } finally {
      setBusyAction(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    void (async () => {
      setBusyAction('refresh');
      setActionError(null);
      try {
        await loadHistory();
      } catch (err) {
        if (!mounted) return;
        const message = err instanceof Error ? err.message : 'Could not load saved reports.';
        setActionError(message);
      } finally {
        if (mounted) {
          setBusyAction(null);
          setInitialLoadDone(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadHistory]);

  const handleOpen = async (id: string) => {
    setActionError(null);
    setBusyAction(`open:${id}`);
    try {
      await openSavedAnalysis(id);
      onClose?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not open this saved report.';
      setActionError(message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    setBusyAction(`delete:${id}`);
    try {
      const deletingActive = activeReportId === id;
      await deleteSavedAnalysis(id);
      if (deletingActive) {
        // Avoid leaving the dashboard showing a report that no longer exists in storage.
        resetFlow();
        onClose?.();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not delete this saved report.';
      setActionError(message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearData = async () => {
    modal.closeAll();
    setActionError(null);
    setBusyAction('clear');
    try {
      await clearHistory();
      resetFlow();
      onClose?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not clear saved reports.';
      setActionError(message);
    } finally {
      setBusyAction(null);
    }
  };

  if (!initialLoadDone && history.length === 0) {
    return <LoadingState label="Loading saved reports…" />;
  }

  if (history.length === 0) {
    return (
      <Stack gap="md">
        {actionError ? (
          <ErrorState
            title="Could not load saved reports"
            message={actionError}
            retryLabel="Try again"
            onRetry={() => void handleRefresh()}
          />
        ) : (
          <EmptyState
            icon={<History size={48} />}
            title="No saved reports yet"
            description="Your analysed reports will appear here after you confirm & analyse a blood report. All data stays on this device — raw PDFs are never saved."
            actionLabel={onClose ? 'Close' : undefined}
            onAction={onClose}
          />
        )}
      </Stack>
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
            onClick={() => void handleRefresh()}
            loading={busyAction === 'refresh'}
            disabled={busyAction !== null}
          >
            Refresh
          </Button>
          <Button
            variant="light"
            color="red"
            size="xs"
            leftSection={<Delete size={14} />}
            loading={busyAction === 'clear'}
            disabled={busyAction !== null}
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
                        onClick={() => void handleClearData()}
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

      {actionError ? (
        <ErrorState
          title="History action failed"
          message={actionError}
          retryLabel="Reload saved reports"
          onRetry={() => void handleRefresh()}
        />
      ) : null}

      {isMobile ? (
        // Mobile: stacked full-width cards
        <Stack gap="sm">
          {history.map((record) => (
            <ReportHistoryItem
              key={record.id}
              record={record}
              onOpen={handleOpen}
              onDelete={handleDelete}
              busy={busyAction !== null}
              busyAction={
                busyAction === `open:${record.id}`
                  ? 'open'
                  : busyAction === `delete:${record.id}`
                    ? 'delete'
                    : null
              }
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
              onOpen={handleOpen}
              onDelete={handleDelete}
              busy={busyAction !== null}
              busyAction={
                busyAction === `open:${record.id}`
                  ? 'open'
                  : busyAction === `delete:${record.id}`
                    ? 'delete'
                    : null
              }
            />
          ))}
        </Group>
      )}
    </Stack>
  );
}
