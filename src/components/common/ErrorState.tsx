import { Alert, Button, Stack, Text } from '@mantine/core';
import { AlertCircle } from 'lucide-react';

export type ErrorStateProps = {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try again',
  onRetry,
}: ErrorStateProps) {
  return (
    <Alert
      color="red"
      variant="light"
      radius="lg"
      icon={<AlertCircle size={18} />}
      title={title}
    >
      <Stack gap="sm">
        <Text size="sm">{message}</Text>
        {onRetry ? (
          <Button size="xs" variant="light" color="red" w="fit-content" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
      </Stack>
    </Alert>
  );
}
