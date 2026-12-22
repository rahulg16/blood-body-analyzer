import { Component, type ErrorInfo, type PropsWithChildren, useEffect } from 'react';
import { Center, Container, Stack, Group, Text, Title, Button, Card } from '@mantine/core';
import { Activity } from 'lucide-react';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { AppProviders } from './app/providers';
import { AppLayout } from './app/AppLayout';
import { EmptyState } from './components/common/EmptyState';
import { ErrorState } from './components/common/ErrorState';
import { LoadingState } from './components/common/LoadingState';
import ProfileForm from './features/profile/components/ProfileForm';
import { PdfUploadDropzone } from './features/upload/components/PdfUploadDropzone';
import { ReviewExtractedValues } from './features/report/components/ReviewExtractedValues';
import { ReportSummary } from './features/report/components/ReportSummary';
import { MarkerList } from './features/report/components/MarkerList';
import { RecommendationList } from './features/recommendations/components/RecommendationList';
import { BodyCanvas } from './features/body-map/components/BodyCanvas';
import { BodyPartPanel } from './features/body-map/components/BodyPartPanel';
import { useAnalyzerStore } from './store/useAnalyzerStore';
import type { AnalysisResult } from './types/analysis';
import type { AnalysisStatus } from './store/useAnalyzerStore';
import type { BodyPartId } from './types/body';

type BoundaryState = { error: Error | null };

class AppErrorBoundary extends Component<PropsWithChildren, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unexpected app error', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }

    return (
      <Center mih="100vh" p="md">
        <div style={{ width: '100%', maxWidth: 560 }}>
          <ErrorState
            title="The app hit an unexpected error"
            message={error.message}
            retryLabel="Reload app"
            onRetry={() => window.location.reload()}
          />
        </div>
      </Center>
    );
  }
}

function StepContent() {
  const step = useAnalyzerStore((state) => state.step);
  const analysis = useAnalyzerStore((state) => state.analysis);
  const analysisStatus = useAnalyzerStore((state) => state.analysisStatus);
  const analysisError = useAnalyzerStore((state) => state.analysisError);
  const resetFlow = useAnalyzerStore((state) => state.resetFlow);
  const startNewAnalysis = useAnalyzerStore((state) => state.startNewAnalysis);
  const setStep = useAnalyzerStore((state) => state.setStep);
  const cancelAnalysis = useAnalyzerStore((state) => state.cancelAnalysis);
  const setSelectedMarker = useAnalyzerStore((state) => state.setSelectedMarker);
  const setSelectedPart = useAnalyzerStore((state) => state.setSelectedPart);
  const selectedMarkerId = useAnalyzerStore((state) => state.selectedMarkerId);

  const isMobile = useMediaQuery('(max-width: 767px)') ?? false;

  // Auto-save trigger: once after analysis is confirmed/generated.
  const saveAnalysis = useAnalyzerStore((state) => state.saveAnalysis);
  const saveStatus = useAnalyzerStore((state) => state.saveStatus);
  const loadHistory = useAnalyzerStore((state) => state.loadHistory);

  // Load saved history on app start (non-blocking — failures don't block the UI).
  useEffect(() => {
    void loadHistory().catch(() => {
      showNotification({
        title: 'Saved history unavailable',
        message:
          'Could not load saved reports on this device. You can still analyze a report now.',
        color: 'yellow',
        autoClose: 5000,
      });
    });
  }, [loadHistory]);

  useEffect(() => {
    if (analysisStatus === 'success' && analysis && saveStatus === 'idle') {
      saveAnalysis().catch(() => {
        // Save errors are surfaced via saveStatus -> notification below.
      });
    }
  }, [analysisStatus, analysis, saveStatus, saveAnalysis]);

  useEffect(() => {
    if (saveStatus === 'saved') {
      showNotification({
        title: 'Saved locally',
        message: 'Your analysis has been saved on this device.',
        color: 'teal',
        autoClose: 3000,
      });
    } else if (saveStatus === 'error') {
      showNotification({
        title: 'Save failed',
        message:
          'Could not save this analysis locally. You can still view it now, but it will not persist after reload.',
        color: 'red',
        autoClose: 5000,
      });
    }
  }, [saveStatus]);

  switch (step) {
    case 'profile':
      return <ProfileForm />;
    case 'upload':
      return <PdfUploadDropzone />;
    case 'review':
      return <ReviewExtractedValues />;
    case 'results':
      return (
        <ResultsDashboard
          analysis={analysis}
          analysisStatus={analysisStatus}
          analysisError={analysisError}
          isMobile={isMobile}
          onNewAnalysis={startNewAnalysis}
          onBackToReview={() => setStep('review')}
          onCancelAnalysis={cancelAnalysis}
          onSelectMarker={setSelectedMarker}
          onSelectPart={setSelectedPart}
          selectedMarkerId={selectedMarkerId}
        />
      );
    default:
      return <ErrorState message="Unknown flow step." onRetry={resetFlow} />;
  }
}

interface ResultsDashboardProps {
  analysis: AnalysisResult | null;
  analysisStatus: AnalysisStatus;
  analysisError: string | null;
  isMobile: boolean;
  onNewAnalysis: () => void;
  onBackToReview: () => void;
  onCancelAnalysis: () => void;
  onSelectMarker: (id: string | null) => void;
  onSelectPart: (id: BodyPartId | null) => void;
  selectedMarkerId: string | null;
}

function ResultsDashboard({
  analysis,
  analysisStatus,
  analysisError,
  isMobile,
  onNewAnalysis,
  onBackToReview,
  onCancelAnalysis,
  onSelectMarker,
  onSelectPart,
  selectedMarkerId,
}: ResultsDashboardProps) {
  // Loading state
  if (analysisStatus === 'analyzing') {
    return (
      <Container size="xl" px="md">
        <LoadingState label="Analyzing your report…" />
        <Group justify="center" mt="md" wrap="wrap">
          <Button variant="outline" onClick={onCancelAnalysis}>
            Cancel
          </Button>
          <Button variant="outline" onClick={onBackToReview}>
            Back to review
          </Button>
        </Group>
      </Container>
    );
  }

  // Error state
  if (analysisStatus === 'error') {
    return (
      <Container size="xl" px="md">
        <ErrorState
          title="Analysis failed"
          message={analysisError ?? 'Unknown error'}
          retryLabel="Retry analysis"
          onRetry={onNewAnalysis}
        />
        <Group justify="center" mt="md" wrap="wrap">
          <Button variant="outline" onClick={onBackToReview}>
            Back to review
          </Button>
        </Group>
      </Container>
    );
  }

  // No analysis yet
  if (!analysis) {
    return (
      <Container size="xl" px="md">
        <EmptyState
          icon={<Activity size={24} />}
          title="No analysis yet"
          description="Confirm your extracted marker values to run analysis."
          actionLabel="Back to review"
          onAction={onBackToReview}
        />
      </Container>
    );
  }

  // Results view
  const markerAnalyses = analysis.markers ?? [];

  return (
    <Container size="xl" px="md">
      <Stack gap="lg">
        {/* Summary banner */}
        <ReportSummary
          analysis={analysis}
          onNewAnalysis={onNewAnalysis}
          onBackToReview={onBackToReview}
        />

        {isMobile ? (
          // Mobile: stacked layout
          <Stack gap="lg">
            <Title order={3}>Marker results</Title>
            <MarkerList
              markers={markerAnalyses}
              onSelect={onSelectMarker}
              selectedMarkerId={selectedMarkerId ?? undefined}
              onPartFocus={onSelectPart}
            />
            <Title order={3}>Body map</Title>
            <BodyPartPanel />
            <BodyCanvas />
            <Title order={3}>Recommendations</Title>
            <RecommendationList analyses={markerAnalyses} />
          </Stack>
        ) : (
          // Desktop: split view — markers on left, body map on right
          <Group gap="lg" wrap="wrap">
            <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
              <Title order={3}>Marker results</Title>
              <MarkerList
                markers={markerAnalyses}
                onSelect={onSelectMarker}
                selectedMarkerId={selectedMarkerId ?? undefined}
                onPartFocus={onSelectPart}
              />
            </Stack>
            <Card p="md" withBorder radius="lg" style={{ minWidth: 320, maxWidth: 420, height: '100%' }}>
              <Title order={3}>Body map</Title>
              <Text size="sm" c="dimmed" mb="md">
                Select a body part to focus it in 3D and view related markers.
                Clicking a marker focuses its related part.
              </Text>
              <BodyCanvas />
              <BodyPartPanel />
            </Card>
          </Group>
        )}

        <Title order={3}>Recommendations</Title>
        <RecommendationList analyses={markerAnalyses} />
      </Stack>
    </Container>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppErrorBoundary>
        <AppLayout>
          <StepContent />
        </AppLayout>
      </AppErrorBoundary>
    </AppProviders>
  );
}
