import { Center, Loader, Stack, Text } from '@mantine/core';

export type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label = 'Working…' }: LoadingStateProps) {
  return (
    <Center py="xl" mih={220}>
      <Stack align="center" gap="sm" ta="center">
        <Loader color="tealAccent" size={32} />
        <Text size="sm" c="dimmed">
          {label}
        </Text>
      </Stack>
    </Center>
  );
}
