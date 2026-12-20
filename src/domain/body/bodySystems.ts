/**
 * src/domain/body/bodySystems.ts
 *
 * Body-system metadata (for the 3D body map and result grouping) and
 * status aggregation rules.
 *
 * Body parts are stylised regions representing related systems — NOT
 * disease locations. Each part lists which marker ids relate to it.
 *
 * Pure functions: no DOM, no worker, no IndexedDB dependencies.
 */

import type { BodyPartId, BodySystemStatus } from '../../types/body';
import type { MarkerStatus } from '../../types/marker';

export type BodySystemInfo = {
  id: BodyPartId;
  name: string;
  description: string;
  markerIds: string[];
};

/**
 * Metadata for each 3D body part / system.
 *
 * Marker ids reference canonical ids from the marker dictionary.
 */
export const BODY_SYSTEMS: BodySystemInfo[] = [
  {
    id: 'blood',
    name: 'Blood & immune',
    description:
      'Red and white blood cells, platelets, and oxygen-carrying capacity.',
    markerIds: [
      'hemoglobin',
      'rbc',
      'hematocrit',
      'wbc',
      'platelets',
      'mcv',
      'mch',
      'mchc',
      'ferritin',
    ],
  },
  {
    id: 'metabolic',
    name: 'Metabolic',
    description: 'Blood sugar and longer-term glucose control.',
    markerIds: ['fasting_glucose', 'hbA1c', 'random_glucose'],
  },
  {
    id: 'heart',
    name: 'Heart & circulation',
    description:
      'Cholesterol and lipids — one factor in cardiovascular risk, not a diagnosis.',
    markerIds: [
      'total_cholesterol',
      'ldl',
      'hdl',
      'triglycerides',
      'vldl',
      'cholesterol_ratio',
    ],
  },
  {
    id: 'liver',
    name: 'Liver',
    description:
      'Liver enzymes and proteins — markers of liver stress, not disease.',
    markerIds: ['alt', 'ast', 'alp', 'bilirubin', 'ggt', 'albumin', 'total_protein'],
  },
  {
    id: 'kidneys',
    name: 'Kidneys',
    description:
      'Waste products and filtration — creatinine, BUN, uric acid, eGFR, electrolytes.',
    markerIds: [
      'creatinine',
      'bun',
      'uric_acid',
      'egfr',
      'sodium',
      'potassium',
      'chloride',
    ],
  },
  {
    id: 'thyroid',
    name: 'Thyroid',
    description:
      'Thyroid hormones and TSH — screening markers, not a diagnosis.',
    markerIds: ['tsh', 't3', 't4'],
  },
];

/** Look up a body system by id. */
export function getBodySystem(id: BodyPartId): BodySystemInfo | undefined {
  return BODY_SYSTEMS.find((s) => s.id === id);
}

/** All body systems in display order. */
export function getAllBodySystems(): BodySystemInfo[] {
  return BODY_SYSTEMS;
}

/**
 * Severity rank used for worst-of aggregation.
 * Higher = more severe.
 */
const SEVERITY: Record<BodySystemStatus | 'unknown', number> = {
  no_data: 0,
  good: 1,
  unknown: 1,
  borderline: 2,
  needs_attention: 3,
  concerning: 4,
};

/**
 * Aggregate multiple marker statuses into a single body-system status.
 *
 * Rules:
 *   - No markers → no_data
 *   - Any concerning → concerning
 *   - Else any needs_attention → needs_attention
 *   - Else any borderline → borderline
 *   - Else all good → good
 *
 * @param statuses - Array of { bodyPartId, status } for markers belonging
 *        to this system. Empty array → no_data.
 * @returns BodySystemStatus
 */
export function aggregateSystemStatus(
  statuses: Array<{ bodyPartId: BodyPartId; status: MarkerStatus }>,
): BodySystemStatus {
  if (statuses.length === 0) return 'no_data';

  let worst: BodySystemStatus = 'good';
  for (const s of statuses) {
    const rank = SEVERITY[s.status] ?? 0;
    if (rank > SEVERITY[worst]) {
      worst = s.status as BodySystemStatus;
    }
  }
  return worst;
}

/**
 * Build a one-line plain-language summary for a system given its marker
 * statuses.
 */
export function systemSummary(
  systemId: BodyPartId,
  statuses: Array<{ bodyPartId: BodyPartId; status: MarkerStatus }>,
): string {
  const system = getBodySystem(systemId);
  const status = aggregateSystemStatus(statuses);

  switch (status) {
    case 'concerning':
      return `${system?.name ?? systemId}: one or more values are significantly outside the typical range — consider discussing with a clinician.`;
    case 'needs_attention':
      return `${system?.name ?? systemId}: one or more values are outside the typical range — worth reviewing with a clinician.`;
    case 'borderline':
      return `${system?.name ?? systemId}: one or more values sit close to the edge of the typical range.`;
    case 'good':
      return `${system?.name ?? systemId}: all available values are within the typical range.`;
    case 'no_data':
    default:
      return `${system?.name ?? systemId}: no marker data available for this system.`;
  }
}
