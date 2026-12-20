/**
 * src/domain/body/systemStatus.ts
 *
 * Aggregates per-marker analyses into per-body-system statuses.
 *
 * Rules:
 *   - No markers for a system → no_data
 *   - Any concerning marker → concerning
 *   - Else any needs_attention → needs_attention
 *   - Else any borderline → borderline
 *   - Else all good → good
 *
 * Pure functions: no DOM, no worker, no IndexedDB dependencies.
 */

import type { BodySystemStatus } from '../../types/body';
import type { MarkerStatus } from '../../types/marker';
import type { MarkerAnalysis } from '../../types/analysis';

/**
 * Severity rank used for worst-of aggregation. Higher = more severe.
 */
const SEVERITY: Record<MarkerStatus | BodySystemStatus, number> = {
  no_data: 0,
  good: 1,
  unknown: 1,
  borderline: 2,
  needs_attention: 3,
  concerning: 4,
};

/**
 * Aggregate one system's marker analyses into a single system status.
 */
export function aggregateSystemStatus(
  analyses: MarkerAnalysis[],
): BodySystemStatus {
  if (analyses.length === 0) return 'no_data';

  let worst: BodySystemStatus = 'good';
  for (const a of analyses) {
    const rank = SEVERITY[a.status] ?? 0;
    if (rank > SEVERITY[worst]) {
      worst = a.status as BodySystemStatus;
    }
  }
  return worst;
}

/**
 * Count markers per status within a system.
 */
export function countByStatus(
  analyses: MarkerAnalysis[],
): Record<MarkerStatus, number> {
  const counts: Record<MarkerStatus, number> = {
    good: 0,
    borderline: 0,
    needs_attention: 0,
    concerning: 0,
    unknown: 0,
  };
  for (const a of analyses) {
    counts[a.status] = (counts[a.status] ?? 0) + 1;
  }
  return counts;
}

/**
 * Build a plain-language summary for a system given its analyses.
 */
export function systemSummary(
  systemName: string,
  analyses: MarkerAnalysis[],
): string {
  const status = aggregateSystemStatus(analyses);
  const counts = countByStatus(analyses);

  switch (status) {
    case 'concerning':
      return `${systemName}: one or more values are significantly outside the typical range — consider discussing with a clinician.`;
    case 'needs_attention':
      return `${systemName}: one or more values are outside the typical range — worth reviewing with a clinician.`;
    case 'borderline':
      return `${systemName}: one or more values sit close to the edge of the typical range.`;
    case 'good':
      return `${systemName}: all ${counts.good} available value(s) are within the typical range.`;
    case 'no_data':
    default:
      return `${systemName}: no marker data available for this system.`;
  }
}
