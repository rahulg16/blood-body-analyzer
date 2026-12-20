import type { PropsWithChildren } from 'react';
import {
  ActionIcon,
  AppShell,
  Button,
  Container,
  Group,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { Activity, Plus, RotateCcw } from 'lucide-react';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner';
import { useAnalyzerStore } from '../store/useAnalyzerStore';
import classes from './AppLayout.module.css';

export function AppLayout({ children }: PropsWithChildren) {
  const step = useAnalyzerStore((state) => state.step);
  const resetFlow = useAnalyzerStore((state) => state.resetFlow);
  const startNewAnalysis = useAnalyzerStore((state) => state.startNewAnalysis);

  const showStartOver = step !== 'profile';
  const showNewAnalysis = step === 'results';

  return (
    <AppShell header={{ height: 72 }} padding="md">
      <AppShell.Header className={classes.header}>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap" gap="xs">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon
                size={40}
                radius="md"
                variant="light"
                color="tealAccent"
                style={{ flexShrink: 0 }}
              >
                <Activity size={22} />
              </ThemeIcon>
              <div className={classes.brandText}>
                <Text fw={700} lh={1.1} truncate>
                  Blood Body Analyzer
                </Text>
                <Text size="xs" c="dimmed" hiddenFrom="sm" truncate>
                  Private, on-device report understanding
                </Text>
              </div>
            </Group>

            <Group gap="xs" wrap="nowrap" style={{ flexShrink: 0 }}>
              {showStartOver ? (
                <>
                  <ActionIcon
                    hiddenFrom="sm"
                    variant="subtle"
                    color="gray"
                    aria-label="Start over"
                    onClick={resetFlow}
                  >
                    <RotateCcw size={18} />
                  </ActionIcon>
                  <Button
                    visibleFrom="sm"
                    variant="subtle"
                    color="gray"
                    size="sm"
                    leftSection={<RotateCcw size={16} />}
                    onClick={resetFlow}
                  >
                    Start over
                  </Button>
                </>
              ) : null}

              {showNewAnalysis ? (
                <>
                  <ActionIcon
                    hiddenFrom="sm"
                    variant="light"
                    color="tealAccent"
                    aria-label="New analysis"
                    onClick={startNewAnalysis}
                  >
                    <Plus size={18} />
                  </ActionIcon>
                  <Button
                    visibleFrom="sm"
                    variant="light"
                    color="tealAccent"
                    size="sm"
                    leftSection={<Plus size={16} />}
                    onClick={startNewAnalysis}
                  >
                    New analysis
                  </Button>
                </>
              ) : null}
            </Group>
          </Group>
        </Container>
      </AppShell.Header>

      <AppShell.Main className={classes.main}>
        <Container size="lg" py="xl">
          <Stack gap="lg">
            <DisclaimerBanner />
            {children}
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
