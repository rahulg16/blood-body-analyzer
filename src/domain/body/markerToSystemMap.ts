/**
 * src/domain/body/markerToSystemMap.ts
 *
 * Maps each canonical marker id to the body system(s) it relates to.
 * Some markers are systemic (e.g. WBC relates to blood/immune broadly)
 * and map to multiple systems; most map to one.
 *
 * Marker ids are canonical ids from markerDictionary / markerStandards.
 * System ids are BodyPartId values from types/body.ts.
 *
 * Pure data: no functions, no dependencies.
 */

import type { BodyPartId } from '../../types/body';

export type MarkerSystemMap = Record<string, BodyPartId[]>;

/**
 * Canonical marker id → related body system ids.
 *
 * Every marker in the v1 dictionary should appear here so that analyzeMarker
 * can populate relatedBodyParts and systemStatus can group markers.
 */
export const MARKER_TO_SYSTEM: MarkerSystemMap = {
  // Blood / immune
  hemoglobin: ['blood'],
  rbc: ['blood'],
  hematocrit: ['blood'],
  wbc: ['blood'],
  platelets: ['blood'],
  mcv: ['blood'],
  mch: ['blood'],
  mchc: ['blood'],
  ferritin: ['blood'],

  // Metabolic
  fasting_glucose: ['metabolic'],
  hbA1c: ['metabolic'],
  random_glucose: ['metabolic'],

  // Heart / circulation
  total_cholesterol: ['heart'],
  ldl: ['heart'],
  hdl: ['heart'],
  triglycerides: ['heart'],
  vldl: ['heart'],
  cholesterol_ratio: ['heart'],

  // Liver
  alt: ['liver'],
  ast: ['liver'],
  alp: ['liver'],
  bilirubin: ['liver'],
  ggt: ['liver'],
  albumin: ['liver'],
  total_protein: ['liver'],

  // Kidneys
  creatinine: ['kidneys'],
  bun: ['kidneys'],
  uric_acid: ['kidneys'],
  egfr: ['kidneys'],
  sodium: ['kidneys'],
  potassium: ['kidneys'],
  chloride: ['kidneys'],

  // Thyroid
  tsh: ['thyroid'],
  t3: ['thyroid'],
  t4: ['thyroid'],

  // Vitamins / minerals (map to the most related system)
  vitamin_d: ['metabolic', 'kidneys'],
  vitamin_b12: ['blood', 'metabolic'],
  calcium: ['kidneys', 'metabolic'],
};

/**
 * Look up the body system ids for a marker. Returns empty array when
 * the marker id is unknown.
 */
export function getMarkerSystems(markerId: string): BodyPartId[] {
  return MARKER_TO_SYSTEM[markerId] ?? [];
}

/** All marker ids known to the map. */
export function getMappedMarkerIds(): string[] {
  return Object.keys(MARKER_TO_SYSTEM);
}
