import { Card, Center, Text, Button } from '@mantine/core'
import { useAnalyzerStore } from '../../../store/useAnalyzerStore'

export default function ProfileSummary() {
  const { profile } = useAnalyzerStore()

  if (!profile) return null

  return (
    <Card p="lg" shadow="sm">
      <Center>
        <Text>Profile saved</Text>
        <br />
        <Text size="sm">
          {profile.age !== undefined ? `${profile.age}` : '—'} years old{' '}
          {profile.sex !== undefined ? `(${profile.sex})` : ''}
        </Text>
        <br />
        <Button
          onClick={() => {
            // stay in upload step; profile remains
          }}
          style={{ my: 'sm' }}
        >
          Continue
        </Button>
      </Center>
    </Card>
  )
}