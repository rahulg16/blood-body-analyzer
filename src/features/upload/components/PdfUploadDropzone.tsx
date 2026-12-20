/**
 * src/features/upload/components/PdfUploadDropzone.tsx
 *
 * Main upload UI for the PDF import step. Uses the @mantine/dropzone
 * component for drag-and-drop file selection, shows file metadata, a
 * load-sample button, clearable validation errors, and delegates
 * progress/success/error rendering to ParseProgress.
 */

import { Button, Card, Group, Stack, Text, Alert, Badge } from '@mantine/core';
import { Dropzone, DropzoneAccept, DropzoneIdle, DropzoneReject } from '@mantine/dropzone';
import { FileText, Download, AlertTriangle, Plus } from 'lucide-react';
import { ParseProgress } from './ParseProgress';
import { usePdfImport } from '../hooks/usePdfImport';

const MAX_PDF_SIZE = 10 * 1024 * 1024;

export function PdfUploadDropzone() {
  const {
    file,
    selectedFileName,
    error,
    isParsing,
    hasError,
    hasReport,
    handleFileSelect,
    handleCancel,
    handleRetry,
    handleClearError,
    handleLoadSample,
    setError,
  } = usePdfImport();

  return (
    <Card p="xl" shadow="sm" withBorder>
      <Stack gap="md">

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
              setError('File is too large. Maximum size is 10 MB.');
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
                Drag and drop a PDF file here, or click to browse. Parsing runs
                in a background worker — your file never leaves your device.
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

            {Boolean(file || selectedFileName) && (
              <Group align="center" justify="center" gap="sm" wrap="wrap">
                <Badge color="teal" size="xs">
                  {selectedFileName}
                </Badge>
                {file?.size && (
                  <Text size="xs" c="dimmed">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </Text>
                )}
                <Button
                  size="xs"
                  variant="outline"
                  color="red"
                  disabled={!isParsing}
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
              </Group>
            )}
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
