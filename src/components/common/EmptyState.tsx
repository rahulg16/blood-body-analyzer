import type { ReactNode } from 'react';
import { Button, Center, Stack, Text, ThemeIcon, Title } from '@mantine/core';

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Center py="xl" mih={260}>
      <Stack align="center" gap="sm" ta="center" maw={520}>
        {icon ? (
          <ThemeIcon size={48} radius="xl" variant="light" color="tealAccent">
            {icon}
          </ThemeIcon>
        ) : null}
        <Title order={3}>{title}</Title>
        {description ? (
          <Text c="dimmed" size="sm">
            {description}
          </Text>
        ) : null}
        {actionLabel && onAction ? (
          <Button variant="light" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </Stack>
    </Center>
  );
}
