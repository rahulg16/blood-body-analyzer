/**
 * src/domain/analysis/recommendations.ts
 *
 * Safe, general suggestions per marker status and body system category.
 *
 * Rules:
 *   - No diagnosis
 *   - No medication advice
 *   - No emergency or self-treatment instructions
 *   - Always frame as "may help", "consider discussing with a clinician"
 *
 * Pure function: no DOM, no worker, no IndexedDB dependencies.
 */

import type { BodyPartId } from '../../types/body';
import type { MarkerStatus } from '../../types/marker';

/**
 * Safe general suggestions for a marker given its status and primary body
 * system. Every entry ends with a clinician follow-up nudge when
 * appropriate.
 */
export function recommendationsForStatus(
  status: MarkerStatus,
  system?: BodyPartId | null,
): string[] {
  const general: Record<MarkerStatus, string[]> = {
    good: [
      'This value is within the typical range.',
      'Maintain your current habits — balanced meals, regular activity, and adequate sleep support healthy results.',
    ],
    borderline: [
      'This value is close to the edge of the typical range.',
      'It may be normal for you, but is worth noting and re-checking at your next routine visit.',
      'Stay hydrated and keep up balanced nutrition and regular activity.',
    ],
    needs_attention: [
      'This value is outside the typical reference range.',
      'Consider discussing it with a qualified clinician at your next visit.',
      'Bring any symptoms (fatigue, pain, changes in habits) to the conversation.',
    ],
    concerning: [
      'This value is significantly outside the typical reference range.',
      'Please consult a qualified clinician promptly to discuss what it may mean for you.',
      'Do not start or stop any medication based on this result alone.',
    ],
    unknown: [
      'Not enough information to assess this marker (missing value, range, or unit mismatch).',
      'Consider adding the value or reference range if you have it, or discuss with a clinician.',
    ],
  };

  const systemSpecific: Record<BodyPartId, string[]> = {
    blood: [
      'Stay hydrated and eat iron-rich foods (leafy greens, legumes, meat) as part of a balanced diet.',
    ],
    metabolic: [
      'Regular meals, fibre-rich foods, and daily movement support steady blood sugar.',
      'Discuss fasting glucose or HbA1c targets with your clinician.',
    ],
    heart: [
      'A heart-friendly pattern includes more vegetables, fruits, wholegrains, and unsaturated fats; less saturated fat and salt.',
      'Regular activity and not smoking support healthy cholesterol levels.',
    ],
    liver: [
      'Limiting alcohol and maintaining a healthy weight support liver health.',
      'Discuss any medicines or supplements with your clinician, as some can affect liver enzymes.',
    ],
    kidneys: [
      'Stay well hydrated and limit added salt to support kidney function.',
      'If you have diabetes or high blood pressure, keeping those under control helps protect the kidneys.',
    ],
    thyroid: [
      'Thyroid results are interpreted together with symptoms and repeat testing.',
      'Discuss energy, weight, or temperature changes with your clinician.',
    ],
  };

  const base = [...general[status]];
  if (system && systemSpecific[system]) {
    base.push(...systemSpecific[system]);
  }

  // Concerning and needs_attention always get the clinician nudge explicitly.
  if ((status === 'concerning' || status === 'needs_attention') && !base.some((s) => s.includes('clinician'))) {
    base.push('Consider discussing this result with a qualified clinician.');
  }

  return base;
}
