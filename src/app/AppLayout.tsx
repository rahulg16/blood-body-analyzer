import {
  Alert,
  AppShell,
  Badge,
  Container,
  Group,
  List,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { Activity, CheckCircle2, ShieldCheck } from 'lucide-react';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner';
import classes from './AppLayout.module.css';

export function AppLayout() {
  return (
    <AppShell header={{ height: 72 }} padding="md">
      <AppShell.Header className={classes.header}>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <ThemeIcon size={40} radius="md" variant="light" color="tealAccent">
                <Activity size={22} />
              </ThemeIcon>
              <div>
                <Text fw={700} lh={1.1}>
                  Blood Body Analyzer
                </Text>
                <Text size="xs" c="dimmed">
                  Private, on-device report understanding
                </Text>
              </div>
            </Group>
            <Badge variant="light" color="tealAccent" size="lg" visibleFrom="sm">
              Phase 1 scaffold
            </Badge>
          </Group>
        </Container>
      </AppShell.Header>

      <AppShell.Main className={classes.main}>
        <Container size="lg" py="xl">
          <Stack gap="lg">
            <div className={classes.hero}>
              <Badge variant="outline" color="tealAccent" w="fit-content">
                Educational tool
              </Badge>
              <Title order={1} className={classes.title}>
                Understand your blood report in plain language.
              </Title>
              <Text c="dimmed" size="lg" maw={760}>
                This foundation sets up the Mantine-powered, client-side app shell. Next
                steps will add profile intake, PDF extraction in a worker, review, and a
                body-system visualization.
              </Text>
            </div>

            <DisclaimerBanner />

            <Alert
              icon={<ShieldCheck size={18} />}
              color="tealAccent"
              variant="light"
              radius="lg"
              title="Scaffold ready"
            >
              <Stack gap="xs">
                <Text size="sm">
                  The app is running with Mantine theming, PostCSS preset, and a clinical
                  visual baseline.
                </Text>
                <List
                  spacing={6}
                  size="sm"
                  icon={
                    <ThemeIcon color="tealAccent" size={20} radius="xl" variant="light">
                      <CheckCircle2 size={12} />
                    </ThemeIcon>
                  }
                >
                  <List.Item>No Tailwind — Mantine theme + CSS Modules only.</List.Item>
                  <List.Item>Client-side only; no backend and no raw PDF storage.</List.Item>
                  <List.Item>Next task: profile intake flow and flow-state store.</List.Item>
                </List>
              </Stack>
            </Alert>
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
