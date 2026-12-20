/**
 * src/features/upload/components/ParseProgress.tsx
 *
 * Progress UI for the PDF import flow. Shows a Mantine Progress bar with
 * page X/Y and current stage, plus cancel button and success/error alerts.
 */

import type { ReactNode } from 'react';
import {
  Button,
  Card,
  Group,
  Progress,
  Stack,
  Text,
  Title,
  Alert,
} from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';

const STAGE_LABELS: Record<string, string> = {
  extracting: 'Extracting text',
  matching: 'Matching markers',
};

export function ParseProgress() {
  const {
    importStatus,
    parseProgress,
    parsedReport,
    importError,
    cancelPdfImport,
  } = useAnalyzerStore();

  const isParsing = importStatus === 'parsing';
  const isSuccess = importStatus === 'success';
  const isError = importStatus === 'error';

  const currentPage = parseProgress?.page ?? 0;
  const totalPages = parseProgress?.totalPages ?? 0;
  const stage = parseProgress?.stage ?? 'extracting';

  const percent = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;

  if (isSuccess && parsedReport) {
    return (
      <Alert color="teal" variant="light" radius="lg">
        <Stack gap="sm">
          <Text fw={700}>
            Parsing complete — {parsedReport.markers.length} marker(s) found
          </Text>
          {parsedReport.sourceMeta.pageCount && (
            <Text size="sm" c="dimmed">
              {parsedReport.sourceMeta.fileName} •{' '}
              {parsedReport.sourceMeta.pageCount} page(s)
            </Text>
          )}
          {parsedReport.warnings.length > 0 && (
            <Text size="sm" c="dimmed">{parsedReport.warnings[0]}</Text>
          )}
          {!parsedReport.sourceMeta.extractedTextAvailable && (
            <Text size="sm" c="dimmed">
              No extractable text was found in this PDF (likely a scanned
              image). You can review and add markers manually in the next step.
            </Text>
          )}
        </Stack>
      </Alert>
    );
  }

  if (isError) {
    return (
      <Alert color="red" variant="light" radius="lg">
        <Stack gap="sm">
          <Text fw={700}>Parse error</Text>
          {importError ? (
            <Text size="sm" c="dimmed">{importError}</Text>
          ) : (
            <Text size="sm" c="dimmed">
              Unable to extract data from the PDF. Try a different file or use
              the sample report.
            </Text>
          )}
        </Stack>
      </Alert>
    );
  }

  if (!isParsing) return null;

  return (
    <Card p="lg" shadow="sm">
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap">
          <Title order={4}>Processing your report</Title>
          <Button
            size="xs"
            variant="outline"
            color="red"
            onClick={cancelPdfImport}
            disabled={!parseProgress}
          >
            Cancel
          </Button>
        </Group>

        <Text size="sm" c="dimmed">
          {STAGE_LABELS[stage]} — page {currentPage} of {totalPages}
        </Text>

        <Progress value={percent} striped size="md" />

        <Text size="xs" c="dimmed" ta="center">
          This runs in a background worker — your page stays responsive.
        </Text>
      </Stack>
    </Card>
  );
}

export type ParseProgressProps = {
  children?: ReactNode;
};
