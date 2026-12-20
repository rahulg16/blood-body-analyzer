/**
 * src/features/body-map/constants/organData.ts
 *
 * Anatomically-inspired organ definitions for the fullscreen 3D body map.
 * All organs are built procedurally from Three.js primitives — no external
 * model files needed. Each organ lists its position, color, and related
 * marker IDs for two-way sync with the report dashboard.
 */

import type { BodyPartId } from '../../../types/body';

export type OrganInfo = {
  id: BodyPartId;
  name: string;
  description: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: number; // hex
  markerIds: string[];
  system: 'circulatory' | 'digestive' | 'respiratory' | 'endocrine' | 'excretory' | 'immune';
};

export const ORGANS: OrganInfo[] = [
  // Circulatory
  {
    id: 'heart',
    name: 'Heart',
    description:
      'Pumps blood through the circulatory system. Cholesterol and lipids affect cardiovascular health.',
    position: [0, 0.4, 0],
    rotation: [0, 0, -0.3],
    scale: [1, 1, 1],
    color: 0x8b0000, // dark red
    markerIds: ['total_cholesterol', 'ldl', 'hdl', 'triglycerides', 'vldl', 'cholesterol_ratio'],
    system: 'circulatory',
  },
  {
    id: 'blood',
    name: 'Blood & Vessels',
    description:
      'Red and white blood cells, platelets, and oxygen-carrying capacity.',
    position: [0, -0.1, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: 0xff0000, // red
    markerIds: ['hemoglobin', 'rbc', 'hematocrit', 'wbc', 'platelets', 'mcv', 'mch', 'mchc'],
    system: 'circulatory',
  },

  // Digestive
  {
    id: 'liver',
    name: 'Liver',
    description:
      'Liver enzymes and proteins — markers of liver stress, not disease.',
    position: [1.2, -0.3, 0],
    rotation: [0, 0.2, 0.1],
    scale: [1.3, 1, 1],
    color: 0xb22222, // firebrick
    markerIds: ['alt', 'ast', 'alp', 'bilirubin', 'ggt', 'albumin', 'total_protein'],
    system: 'digestive',
  },
  {
    id: 'stomach',
    name: 'Stomach',
    description:
      'Produces acid and enzymes for digestion. Affected by diet and metabolism.',
    position: [-1.1, -0.4, 0.3],
    rotation: [0, -0.2, 0.2],
    scale: [0.8, 0.7, 0.6],
    color: 0xcd853f, // peru
    markerIds: ['fasting_glucose', 'hbA1c'],
    system: 'digestive',
  },
  {
    id: 'intestines',
    name: 'Intestines',
    description:
      'Absorbs nutrients and eliminates waste. Linked to metabolic health.',
    position: [-0.3, -1.1, 0],
    rotation: [0, 0, 0],
    scale: [1.1, 0.9, 0.7],
    color: 0xdeb887, // burlywood
    markerIds: ['fasting_glucose', 'hbA1c', 'random_glucose'],
    system: 'digestive',
  },

  // Excretory
  {
    id: 'kidneys',
    name: 'Kidneys',
    description:
      'Filter waste from blood. Creatinine, BUN, uric acid, and eGFR.',
    position: [-1.3, -0.5, 0],
    rotation: [0, 0.1, -0.1],
    scale: [0.9, 1.1, 0.8],
    color: 0x8fbc8f, // dark sea green
    markerIds: ['creatinine', 'bun', 'uric_acid', 'egfr', 'sodium', 'potassium', 'chloride'],
    system: 'excretory',
  },

  // Endocrine
  {
    id: 'thyroid',
    name: 'Thyroid',
    description:
      'Thyroid hormones and TSH — screening markers, not a diagnosis.',
    position: [0, 0.9, -0.4],
    rotation: [0, 0, 0],
    scale: [0.5, 0.5, 0.5],
    color: 0xffd700, // gold
    markerIds: ['tsh', 't3', 't4'],
    system: 'endocrine',
  },

  // Respiratory (added for completeness)
  {
    id: 'lungs',
    name: 'Lungs',
    description:
      'Oxygen and carbon dioxide exchange. Affected by cardiovascular health.',
    position: [0, 0.5, -0.8],
    rotation: [0, 0, 0],
    scale: [1.4, 1, 1],
    color: 0x98fb98, // pale green
    markerIds: ['rbc', 'hemoglobin'],
    system: 'respiratory',
  },
];

/** Map markerId -> organ IDs it relates to (for two-way sync). */
export function buildMarkerToOrganMap(): Record<string, BodyPartId[]> {
  const map: Record<string, BodyPartId[]> = {};
  for (const organ of ORGANS) {
    for (const markerId of organ.markerIds) {
      if (!map[markerId]) map[markerId] = [];
      map[markerId].push(organ.id);
    }
  }
  return map;
}

export const MARKER_TO_ORGAN = buildMarkerToOrganMap();
