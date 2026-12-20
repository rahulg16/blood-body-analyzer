import { Component, type ErrorInfo, type PropsWithChildren } from 'react';
import { Badge, Button, Card, Center, Group, Stack, Text, Title } from '@mantine/core';
import { Activity, ArrowRight, FileText, ListChecks } from 'lucide-react';
import { AppProviders } from './app/providers';
import { AppLayout } from './app/AppLayout';
import { EmptyState } from './components/common/EmptyState';
import { ErrorState } from './components/common/ErrorState';
import { useAnalyzerStore } from './store/useAnalyzerStore';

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

function ProfileStep() {
  const setProfile = useAnalyzerStore((state) => state.setProfile);
  const setStep = useAnalyzerStore((state) => state.setStep);

  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <Badge variant="outline" color="tealAccent" w="fit-content">
          Educational tool
        </Badge>
        <Title order={1} fz={{ base: 28, sm: 36 }} lh={1.15} maw={860}>
          Understand your blood report in plain language.
        </Title>
        <Text c="dimmed" size="lg" maw={760}>
          Share a few basics, then add a report. Everything stays on this device.
        </Text>
      </Stack>

      <Card>
        <Stack gap="sm">
          <Group gap="sm">
            <Badge variant="light" color="slate">
              Task 2 scaffold
            </Badge>
          </Group>
          <Text fw={600}>Profile intake is next</Text>
          <Text size="sm" c="dimmed">
            The validated profile form is built in the next task. This placeholder lets the
            flow state, header actions, and shared fallback views be verified now.
          </Text>
          <Button
            mt="xs"
            w="fit-content"
            rightSection={<ArrowRight size={16} />}
            onClick={() => {
              setProfile({});
              setStep('upload');
            }}
          >
            Continue to upload (placeholder)
          </Button>
        </Stack>
      </Card>
    </Stack>
  );
}

function StepContent() {
  const step = useAnalyzerStore((state) => state.step);
  const resetFlow = useAnalyzerStore((state) => state.resetFlow);
  const startNewAnalysis = useAnalyzerStore((state) => state.startNewAnalysis);

  switch (step) {
    case 'profile':
      return <ProfileStep />;
    case 'upload':
      return (
        <EmptyState
          icon={<FileText size={24} />}
          title="Upload your report"
          description="PDF dropzone and worker-based text extraction are added in a later task."
          actionLabel="Start over"
          onAction={resetFlow}
        />
      );
    case 'review':
      return (
        <EmptyState
          icon={<ListChecks size={24} />}
          title="Review extracted values"
          description="Editable marker review is added in a later task."
          actionLabel="Start over"
          onAction={resetFlow}
        />
      );
    case 'results':
      return (
        <EmptyState
          icon={<Activity size={24} />}
          title="Results will appear here"
          description="Plain-language analysis and the body map are added in later tasks."
          actionLabel="New analysis"
          onAction={startNewAnalysis}
        />
      );
    default:
      return <ErrorState message="Unknown flow step." onRetry={resetFlow} />;
  }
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
