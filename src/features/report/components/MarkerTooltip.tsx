import { Tooltip } from '@mantine/core';
import { getMarkerExplanation } from '@/domain/markers/markerExplanations';
import type { MarkerAnalysis } from '@/types/analysis';

/**
 * Tooltip component for a marker card.
 * Shows the short plain-English explanation of the marker.
 */
export function MarkerTooltip({ markerId, _value, _unit }: { markerId: string; value?: number; unit?: string }) {
  const explanation = getMarkerExplanation(markerId);

  return (
    <Tooltip style={{ maxWidth: 360 }} position="top">
      <Tooltip.Arrow />
      <Tooltip.Title>{explanation.short}</Tooltip.Title>
      <Tooltip.Text>
        {explanation.long}
      </Tooltip.Text>
    </Tooltip>
  );
}

/**
 * Helper to format a value + unit label for display.
 */
export function useMarkerValueLabel(value?: number | null, unit?: string | null): string {
  if (value === undefined || value === null) {
    return '—';
  }
  if (!unit) {
    return String(value);
  }
  return `${value}${unit}`;
}

/**
 * Determines the status badge color class and label text for a marker's analysis status.
 */
function statusBadge(status: MarkerAnalysis['status']): {
  color: keyof typeof import('@mantine/core').theme;
  label: string;
} {
  const mapping: Record<MarkerAnalysis['status'], { color: string; label: string }> = {
    good: { color: 'teal', label: 'good' },
    borderline: { color: 'yellow', label: 'borderline' },
    needs_attention: { color: 'orange', label: 'needs attention' },
    concerning: { color: 'red', label: 'concerning' },
    unknown: { color: 'slate', label: 'unknown' },
  };
  return mapping[status] || mapping.unknown;
}

/**
 * Gets the plain-language what-high-may-mean text for a marker.
 */
export function getWhatMayMean(markerId: string): string {
  const explanation = getMarkerExplanation(markerId);
  return explanation.whatHighMayMean;
}

/**
 * Gets the plain-language what-low-may-mean text for a marker.
 */
export function getWhatLowMayMean(markerId: string): string {
  const explanation = getMarkerExplanation(markerId);
  return explanation.whatLowMayMean;
}