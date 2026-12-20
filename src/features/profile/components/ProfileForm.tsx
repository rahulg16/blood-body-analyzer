import { Card, Divider, TextInput, NumberInput, Select, Button, Alert } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { zodResolver } from 'mantine-form-zod-resolver';
import * as z from 'zod';
import { Info } from 'lucide-react';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { Profile, Sex } from '../../../types/profile';

const profileSchema = z.object({
  name: z.string().optional(),
  age: z
    .preprocess((val) => (typeof val === 'number' ? String(val) : val), z.string())
    .refine(
      (val) => {
        if (!val || val.trim() === '') return true;
        const n = Number(val);
        return !isNaN(n) && n >= 0 && n <= 120;
      },
      { message: 'Age must be a number between 0 and 120' }
    )
    .optional(),
  sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  reportDate: z.string().optional(),
});

export default function ProfileForm() {
  const { setProfile, setStep, importStatus } = useAnalyzerStore();

  const form = useForm({
    initialValues: { name: '', age: '', sex: '', reportDate: '' },
    validate: zodResolver(profileSchema),
  });

  const onSubmit = (
    values: { name: string; age: string; sex: string; reportDate: string }
  ) => {
    const profile: Profile = {
      name: values.name || undefined,
      age: values.age ? Number(values.age) : undefined,
      sex: (values.sex as Sex) || undefined,
      reportDate: values.reportDate || undefined,
    };
    setProfile(profile);
    setStep('upload');
  };

  // Inline note when age and sex are both missing
  const values = form.values;
  const hasAgeAndSex = Boolean(values.age && values.sex);

  return (
    <Card p="lg" shadow="sm">
      <form onSubmit={form.onSubmit(onSubmit)} className="space-y-4">
        {!hasAgeAndSex && importStatus !== 'parsing' ? (
          <Alert
            color="orange"
            variant="light"
            icon={<Info size={18} />}
            style={{ marginTop: '0.5rem', fontSize: 'sm' }}
          >
            General adult reference ranges will be used.
          </Alert>
        ) : null}

        <TextInput
          {...form.getInputProps('name')}
          label="Name (optional)"
          placeholder="John Doe"
        />

        <NumberInput
          {...form.getInputProps('age')}
          label="Age (optional, 0-120)"
          min={0}
          max={120}
          placeholder="Age"
        />

        <Select
          {...form.getInputProps('sex')}
          label="Sex (optional)"
          data={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other', label: 'Other' },
            { value: 'prefer_not_to_say', label: 'Prefer not to say' },
          ]}
          placeholder="Select"
        />

        <Divider />

        <DatePickerInput
          {...form.getInputProps('reportDate')}
          label="Report date (optional)"
          placeholder="Select date"
          value={values.reportDate ? new Date(values.reportDate) : undefined}
          onChange={(date: Date | null) => {
            form.setFieldValue('reportDate', date ? date.toISOString().split('T')[0] : '');
          }}
        />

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
  );
}
