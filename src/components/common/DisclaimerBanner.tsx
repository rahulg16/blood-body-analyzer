import { Alert, Text } from '@mantine/core';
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
      <Text size="sm">
        Educational visualization only. Not medical advice or diagnosis. Consult a qualified
        clinician for abnormal results.
      </Text>
    </Alert>
  );
}
