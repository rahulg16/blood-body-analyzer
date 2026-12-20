/**
 * src/features/upload/hooks/usePdfImport.ts
 *
 * React hook for the PDF import flow. Wraps the Zustand store's
 * worker-backed actions with UI-friendly state:
 * - selected file + error state
 * - cancel / retry / clear-error handlers
 * - convenience derived flags (isParsing, hasError)
 *
 * The store owns worker communication; this hook owns UI state.
 */

import { useState } from 'react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';

export type ImportError = string | null;

export function usePdfImport() {
  const {
    importStatus,
    parseProgress,
    parsedReport,
    startPdfImport,
    loadSampleReport,
    cancelPdfImport,
    clearImportError,
  } = useAnalyzerStore();

  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<ImportError>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const isParsing = importStatus === 'parsing';
  const hasError = importStatus === 'error';
  const hasReport = parsedReport !== null;

  /**
   * Handle a file selected via the dropzone or file input.
   * Validates type/size, clears any prior error, dispatches to worker.
   */
  const handleFileSelect = async (selectedFile: File) => {
    setError(null);
    setFile(selectedFile);
    setSelectedFileName(selectedFile.name);

    try {
      await startPdfImport(selectedFile);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to parse PDF.';
      setError(message);
      // Keep the file selected so Retry can re-dispatch the same file.
    }
  };

  const handleCancel = () => {
    cancelPdfImport();
    setFile(null);
    setSelectedFileName(null);
    setError(null);
  };

  const handleRetry = () => {
    if (!file) return;
    setError(null);
    startPdfImport(file).catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to parse PDF.');
    });
  };

  const handleClearError = () => {
    setError(null);
    clearImportError();
  };

  const handleLoadSample = async () => {
    setError(null);
    setFile(null);
    setSelectedFileName(null);

    try {
      await loadSampleReport();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load sample report.'
      );
    }
  };

  return {
    // State
    file,
    selectedFileName,
    error,
    importStatus,
    parseProgress,
    parsedReport,
    isParsing,
    hasError,
    hasReport,

    // Handlers
    handleFileSelect,
    handleCancel,
    handleRetry,
    handleClearError,
    handleLoadSample,
    setError,
  };
}

export type UsePdfImportReturn = ReturnType<typeof usePdfImport>;
