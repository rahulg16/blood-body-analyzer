import { Tooltip } from '@mantine/core';
import type { MarkerAnalysis } from '../../../types/analysis';

import { getMarkerExplanation } from '../../../domain/markers/markerExplanations';

/**
 * Tooltip component for a marker card.
 * Shows the short plain-English explanation of the marker.
 */
export function MarkerTooltip({
  markerId,
}: {
  markerId: string;
}) {
  const explanation = getMarkerExplanation(markerId);
  const label = explanation?.short ?? markerId;

  return (
    <Tooltip style={{ maxWidth: 360 }} position="top" label={label}>
      {markerId}
    </Tooltip>
  );
}

/**
 * Helper to format a value + unit label for display.
 */
export function useMarkerValueLabel(
  value?: number | null,
  unit?: string | null
): string {
  if (value === undefined || value === null) {
    return '—';
  }
  if (!unit) {
    return String(value);
  }
  return `${value} ${unit}`;
}

/**
 * Determines the status badge color and label text for a marker's analysis status.
 */
export function statusBadge(
  status: MarkerAnalysis['status']
): { color: string; label: string } {
  const mapping: Record<
    MarkerAnalysis['status'],
    { color: string; label: string }
  > = {
    good: { color: 'teal', label: 'good' },
    borderline: { color: 'yellow', label: 'borderline' },
    needs_attention: { color: 'orange', label: 'needs attention' },
    concerning: { color: 'red', label: 'concerning' },
    unknown: { color: 'slate', label: 'unknown' },
  };
  return mapping[status] || mapping.unknown;
}
