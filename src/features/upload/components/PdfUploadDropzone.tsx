/**
 * src/features/upload/components/PdfUploadDropzone.tsx
 *
 * PDF upload step UI. Backend-only PDF parsing.
 * All parsing is done on the Express server at http://localhost:4000/api/parse-pdf.
 */

import { Button, Card, Group, Stack, Text, Alert, Badge } from '@mantine/core';
import { Dropzone, DropzoneAccept, DropzoneIdle, DropzoneReject } from '@mantine/dropzone';
import { FileText, Download, AlertTriangle, Plus } from 'lucide-react';
import { ParseProgress } from './ParseProgress';
import { usePdfImportBackend } from '../hooks/usePdfImport.backend';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';

const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB for backend

export function PdfUploadDropzone() {
  const {
    file,
    selectedFileName,
    error,
    importStatus,
    parseProgress,
    parsedReport,
    isParsing,
    hasError,
    hasReport,
    usingBackend,
    backendError,
    handleFileSelect,
    handleCancel,
    handleRetry,
    handleClearError,
    handleLoadSample,
  } = usePdfImportBackend();

  const {
    importError,
  } = useAnalyzerStore();

  return (
    <Card p="xl" shadow="sm" withBorder>
      <Stack gap="md">

        {/* Backend mode only - no toggle needed */}
        <Group justify="space-between" align="center" wrap="wrap">
          <Text c="dimmed" size="sm">
            Backend PDF Parsing
          </Text>
        </Group>

        {/* Error showing backend unavailable or failed */}
        {(usingBackend && backendError) || importError && (
          <Alert color="orange" variant="light" radius="lg" icon={<AlertTriangle size={18} />}>
            <Stack gap="sm">
              <Text fw={700}>Backend parsing error</Text>
              <Text size="sm">{backendError || importError}</Text>
              <Button size="xs" variant="outline" color="orange" onClick={handleRetry}>
                Retry
              </Button>
            </Stack>
          </Alert>
        )}

        {/* Dropzone area */}
        <Dropzone
          accept={{ 'application/pdf': ['.pdf'] }}
          maxSize={MAX_PDF_SIZE}
          onDrop={(acceptedFiles) => {
            const droppedFile = acceptedFiles[0];
            if (droppedFile) handleFileSelect(droppedFile);
          }}
          onReject={(rejections) => {
            const rejection = rejections[0];
            if (!rejection) return;
            const code = rejection.errors[0]?.code;
            if (code === 'file-too-large') {
              setError('File is too large. Maximum size is 50 MB.');
            } else {
              setError('Only PDF files are accepted.');
            }
          }}
        >
          <Stack align="center" gap="sm" p="xl">

            <DropzoneIdle>
              <FileText size={40} color="dimmed" />

              <Text size="lg" fw={700} ta="center">
                Upload your blood report PDF
              </Text>
              <Text c="dimmed" size="sm" ta="center" style={{ maxWidth: 300 }}>
                Parsing runs on your Express backend server. Your file data is processed
                on the server and results are sent back to this device.
              </Text>

              <Button
                leftSection={<Download size={16} />}
                variant="teal"
                disabled={isParsing}
              >
                {isParsing ? 'Parsing…' : 'Choose PDF file'}
              </Button>
            </DropzoneIdle>

            <DropzoneAccept>
              <Alert color="teal" variant="light" radius="md">
                <Text>Drop the PDF here to upload</Text>
              </Alert>
            </DropzoneAccept>

            <DropzoneReject>
              <Alert color="red" variant="light" radius="md">
                <Text>Drop a PDF file here</Text>
              </Alert>
            </DropzoneReject>
          </Stack>
        </Dropzone>

        {/* Validation errors */}
        {error && (
          <Alert color="red" variant="light" radius="lg" icon={<AlertTriangle size={18} />}>
            <Stack gap="sm">
              <Text fw={700}>Invalid file</Text>
              <Text size="sm">{error}</Text>
              <Button size="xs" variant="outline" color="red" onClick={handleClearError}>
                Clear error
              </Button>
            </Stack>
          </Alert>
        )}

        {/* Progress / success / error UI */}
        <ParseProgress />

        {/* Sample report + retry actions */}
        <Group align="center" justify="center" gap="sm" wrap="wrap">
          <Button
            leftSection={<Plus size={16} />}
            variant="outline"
            color="teal"
            size="sm"
            onClick={handleLoadSample}
            disabled={isParsing || hasReport}
          >
            Use sample report
          </Button>

          {hasError && !isParsing && (
            <Button
              leftSection={<AlertTriangle size={16} />}
              variant="outline"
              color="red"
              size="sm"
              onClick={handleRetry}
            >
              Try again
            </Button>
          )}
        </Group>
      </Stack>
    </Card>
  );
}

export type PdfUploadDropzoneProps = {};
