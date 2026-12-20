import { Alert, Stack, Text } from '@mantine/core';
import { Info } from 'lucide-react';

export function DisclaimerBanner() {
  return (
    <Alert
      color="slate"
      variant="light"
      radius="lg"
      icon={<Info size={18} />}
      title="Educational use only"
    >
      <Stack gap="xs">
        <Text size="sm">
          Educational visualization only. Not medical advice or diagnosis. Consult a qualified
          clinician for abnormal results.
        </Text>
        <Text size="sm" fw={700}>
          Privacy: Your data stays on this device. Raw PDF is not saved.
        </Text>
      </Stack>
    </Alert>
  );
}
