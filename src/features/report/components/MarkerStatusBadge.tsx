/**
 * src/features/report/components/MarkerStatusBadge.tsx
 *
 * Accessible status badge for a review row. Never relies on color alone:
 * a text label is always rendered next to the colored indicator.
 */

import type { ReactNode } from 'react';
import { Badge, Group } from '@mantine/core';
import { Check, AlertTriangle, AlertCircle } from 'lucide-react';

export type RowState = 'clear' | 'needs_review' | 'invalid';

interface MarkerStatusBadgeProps {
  state: RowState;
  size?: 'xs' | 'sm' | 'md';
}

const STATE_CONFIG: Record<
  RowState,
  { color: string; label: string; icon: ReactNode }
> = {
  clear: {
    color: 'tealAccent',
    label: 'Clear',
    icon: <Check size={14} strokeWidth={2} />,
  },
  needs_review: {
    color: 'yellow',
    label: 'Needs review',
    icon: <AlertTriangle size={14} strokeWidth={2} />,
  },
  invalid: {
    color: 'red',
    label: 'Invalid',
    icon: <AlertCircle size={14} strokeWidth={2} />,
  },
};

export function MarkerStatusBadge({ state, size = 'xs' }: MarkerStatusBadgeProps) {
  const config = STATE_CONFIG[state];
  return (
    <Badge color={config.color} size={size} variant="light">
      <Group gap="xs" align="center">
        {config.icon}
        <span>{config.label}</span>
      </Group>
    </Badge>
  );
}
