/**
 * usePdfImport - Backend-only PDF parsing.
 * All PDF parsing is done on the Express server.
 * No client-side worker is used.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';

export type ImportError = string | null;

export function usePdfImportBackend() {
  const {
    importStatus,
    parseProgress,
    parsedReport,
    startPdfImport,
    loadSampleReport,
    cancelPdfImport,
    clearImportError,
    setStep,
    resetFlow,
  } = useAnalyzerStore();

  const [file, setFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [usingBackend, setUsingBackend] = useState(true); // Always true - backend only
  const [backendError, setBackendError] = useState<string | null>(null);

  const isParsing = importStatus === 'parsing';
  const hasError = importStatus === 'error';
  const hasReport = parsedReport !== null;

  // No backend check needed - always use backend
  // Just ensure server is running conceptually

  // Parse PDF via backend Express server
  const parsePdfViaBackend = async (file: File) => {
    setUsingBackend(true);
    setBackendError(null);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', new File([await file.arrayBuffer()], file.name, { type: 'application/pdf' }));

      const res = await fetch('http://localhost:4000/api/parse-pdf', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Backend parsing failed');
      }

      const result = await res.json();
      
      if (result.ok && result.report) {
        // Success - finalize in store
        await startPdfImport.finalizeBackend(result.report);
        setUsingBackend(true);
        return true;
      } else {
        setBackendError(result.error || 'Backend parsing failed');
        return false;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Backend parsing failed';
      setError(message);
      setBackendError(message);
      setUsingBackend(false);
      return false;
    }
  };

  /**
   * Handle a file selected via the dropzone or file input.
   */
  const handleFileSelect = async (selectedFile: File) => {
    setError(null);
    setBackendError(null);
    setFile(selectedFile);
    setSelectedFileName(selectedFile.name);
    
    // Always try backend first
    const backendSuccess = await parsePdfViaBackend(selectedFile);
    if (backendSuccess) return; // backend handled it
    
    // Backend failed - show error, cannot fall back to worker
    // (We removed client-side parsing entirely)
  };

  const handleCancel = () => {
    cancelPdfImport();
    setFile(null);
    setSelectedFileName(null);
    setError(null);
    setBackendError(null);
    setUsingBackend(true); // reset to backend mode
  };

  const handleRetry = () => {
    if (!file) return;
    setError(null);
    setBackendError(null);
    parsePdfViaBackend(file);
  };

  const handleClearError = () => {
    setError(null);
    setBackendError(null);
  };

  const handleLoadSample = async () => {
    setError(null);
    setFile(null);
    setSelectedFileName(null);
    setUsingBackend(true);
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
    usingBackend,
    backendError,

    // Handlers
    handleFileSelect,
    handleCancel,
    handleRetry,
    handleClearError,
    handleLoadSample,
  };
}

export type UsePdfImportBackendReturn = ReturnType<typeof usePdfImportBackend>;
