import { useState } from 'react';
import { Card } from '@mantine/core';
import { Alert, TextInput, NumberInput, Select, Button, Divider } from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { Profile, Sex } from '../../../types/profile';

export default function ProfileForm() {
  const [values, setValues] = useState({
    name: '',
    age: '',
    sex: '' as Sex,
    reportDate: '',
  });
  const { setProfile, setStep, importStatus } = useAnalyzerStore();

  // Inline note when age and sex are both missing
  const hasAgeAndSex =
    values.age && values.sex
      ? false
      : importStatus !== 'parsing';

  const onSubmit = () => {
    const profile: Profile = {
      name: values.name || undefined,
      age: values.age ? Number(values.age) : undefined,
      sex: values.sex || undefined,
      reportDate: values.reportDate || undefined,
    };
    setProfile(profile);
    setStep('upload');
  };

  return (
    <Card p="lg" shadow="sm">
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="space-y-4">
        {hasAgeAndSex || importStatus === 'parsing' ? null : (
          <Alert color="orange" style={{ marginTop: '0.5rem', fontSize: 'sm' }}>
            General adult reference ranges will be used.
          </Alert>
        )}

        <TextInput
          label="Name (optional)"
          placeholder="John Doe"
          value={values.name}
          onChange={(e) => setValues({ ...values, name: e.target.value as string })}
        />

        <NumberInput
          label="Age (optional, 0-120)"
          min={0}
          max={120}
          value={values.age || ''}
          onChange={(e) => setValues({ ...values, age: e.target.value as string }) }
        />

        <Select
          label="Sex (optional)"
          value={values.sex || ''}
          onChange={(e) => setValues({ ...values, sex: e.target.value as Sex }) }
        >
          <option value="">Select</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
          <option value="prefer_not_to_say">
            Prefer not to say
          </option>
        </Select>

        <Divider />

        <Button
          type="submit"
          disabled={importStatus === 'parsing'}
          variant="teal"
          style={{ width: '100%' }}
        >
          {importStatus === 'parsing' ? 'Loading…' : 'Confirm & Analyze'}
        </Button>
      </form>
    </Card>
  )
}