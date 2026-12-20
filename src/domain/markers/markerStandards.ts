/**
 * src/domain/markers/markerStandards.ts
 *
 * Bundled standard reference ranges per marker, used when a PDF does not
 * supply a reference range (or as the fallback source in range-source
 * selection: PDF > standard > manual).
 *
 * All ranges are general-adult reference ranges for asymptomatic adults.
 * They are approximate and educational only — not diagnostic thresholds.
 *
 * Sex-specific overrides apply where clinically standard:
 *   - Hemoglobin, hematocrit (male/female)
 *   - HDL cholesterol (male/female lower bound)
 *   - Creatinine, uric acid (male/female)
 *
 * Missing age/sex → general adult range, labelled accordingly.
 *
 * Pure function: no DOM, no worker, no IndexedDB dependencies.
 */

import type { Profile } from '../../types/profile';
import type { RangeSource } from '../../types/marker';

export type StandardRange = {
  min?: number;
  max?: number;
  unit: string;
  source: RangeSource; // always 'standard'
  note?: string;
};

/** A standard range entry, optionally with sex-specific min/max overrides. */
type StandardRangeEntry = StandardRange & {
  sexSpecific?: Record<'male' | 'female', { min?: number; max?: number }>;
};

/**
 * Bundled standard ranges per canonical marker id.
 *
 * Keys must match canonical marker ids used in markerDictionary (and the
 * markerId on ConfirmedMarker).
 */
const STANDARD_RANGES: Record<string, StandardRangeEntry> = {
  // ---------------- Blood / immune ----------------
  hemoglobin: {
    min: 12,
    max: 16,
    unit: 'g/dL',
    source: 'standard',
    note: 'General adult range; male/female ranges differ.',
    sexSpecific: {
      male: { min: 13, max: 17 },
      female: { min: 11, max: 15 },
    },
  },
  rbc: {
    min: 4.0,
    max: 6.0,
    unit: 'million/uL',
    source: 'standard',
    note: 'General adult range.',
  },
  hematocrit: {
    min: 37,
    max: 49,
    unit: '%',
    source: 'standard',
    note: 'General adult range; male/female ranges differ.',
    sexSpecific: {
      male: { min: 40, max: 52 },
      female: { min: 36, max: 48 },
    },
  },
  wbc: {
    min: 4.0,
    max: 11.0,
    unit: 'thousand/uL',
    source: 'standard',
    note: 'General adult range.',
  },
  platelets: {
    min: 150,
    max: 450,
    unit: 'thousand/uL',
    source: 'standard',
    note: 'General adult range.',
  },
  mcv: {
    min: 80,
    max: 100,
    unit: 'fL',
    source: 'standard',
    note: 'General adult range.',
  },
  mch: {
    min: 27,
    max: 34,
    unit: 'pg',
    source: 'standard',
    note: 'General adult range.',
  },
  mchc: {
    min: 32,
    max: 36,
    unit: 'g/dL',
    source: 'standard',
    note: 'General adult range.',
  },

  // ---------------- Metabolic ----------------
  fasting_glucose: {
    min: 70,
    max: 100,
    unit: 'mg/dL',
    source: 'standard',
    note: 'Fasting glucose, general adult range.',
  },
  hbA1c: {
    min: 4.0,
    max: 5.6,
    unit: '%',
    source: 'standard',
    note: 'HbA1c, general adult range (non-diabetic reference).',
  },
  random_glucose: {
    min: 70,
    max: 140,
    unit: 'mg/dL',
    source: 'standard',
    note: 'Random (non-fasting) glucose, approximate adult reference.',
  },

  // ---------------- Heart / cardiovascular ----------------
  total_cholesterol: {
    min: 125,
    max: 200,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult desirable range.',
  },
  ldl: {
    min: 60,
    max: 130,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult reference; lower is generally favourable.',
  },
  hdl: {
    min: 40,
    max: 80,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult range; higher is generally favourable. Female lower bound is typically 50.',
    sexSpecific: {
      male: { min: 40, max: 80 },
      female: { min: 50, max: 80 },
    },
  },
  triglycerides: {
    min: 50,
    max: 150,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult reference; fasting preferred.',
  },
  vldl: {
    min: 5,
    max: 40,
    unit: 'mg/dL',
    source: 'standard',
    note: 'Approximate adult reference.',
  },
  cholesterol_ratio: {
    min: undefined,
    max: 5.0,
    unit: 'ratio',
    source: 'standard',
    note: 'Total cholesterol / HDL ratio; below 5 is generally desirable.',
  },

  // ---------------- Liver ----------------
  alt: {
    min: 7,
    max: 56,
    unit: 'U/L',
    source: 'standard',
    note: 'General adult reference (upper limit varies by lab).',
  },
  ast: {
    min: 10,
    max: 40,
    unit: 'U/L',
    source: 'standard',
    note: 'General adult reference.',
  },
  alp: {
    min: 30,
    max: 120,
    unit: 'U/L',
    source: 'standard',
    note: 'General adult reference.',
  },
  bilirubin: {
    min: 0.1,
    max: 1.2,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult total bilirubin reference.',
  },
  ggt: {
    min: 0,
    max: 30,
    unit: 'U/L',
    source: 'standard',
    note: 'General adult reference.',
  },
  albumin: {
    min: 3.5,
    max: 5.0,
    unit: 'g/dL',
    source: 'standard',
    note: 'General adult reference.',
  },
  total_protein: {
    min: 6.0,
    max: 8.5,
    unit: 'g/dL',
    source: 'standard',
    note: 'General adult reference.',
  },

  // ---------------- Kidneys ----------------
  creatinine: {
    min: 0.6,
    max: 1.3,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult range; male/female ranges differ.',
    sexSpecific: {
      male: { min: 0.7, max: 1.3 },
      female: { min: 0.6, max: 1.1 },
    },
  },
  bun: {
    min: 7,
    max: 20,
    unit: 'mg/dL',
    source: 'standard',
    note: 'Blood urea nitrogen, general adult reference.',
  },
  uric_acid: {
    min: 3.5,
    max: 7.2,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult range; male/female ranges differ.',
    sexSpecific: {
      male: { min: 3.4, max: 7.0 },
      female: { min: 2.4, max: 6.0 },
    },
  },
  egfr: {
    min: 60,
    max: 120,
    unit: 'mL/min/1.73m2',
    source: 'standard',
    note: 'Estimated GFR; age-dependent in real life — general adult reference shown.',
  },
  sodium: {
    min: 135,
    max: 145,
    unit: 'mEq/L',
    source: 'standard',
    note: 'General adult reference.',
  },
  potassium: {
    min: 3.5,
    max: 5.0,
    unit: 'mEq/L',
    source: 'standard',
    note: 'General adult reference.',
  },
  chloride: {
    min: 98,
    max: 106,
    unit: 'mEq/L',
    source: 'standard',
    note: 'General adult reference.',
  },

  // ---------------- Thyroid ----------------
  tsh: {
    min: 0.4,
    max: 4.0,
    unit: 'uIU/mL',
    source: 'standard',
    note: 'General adult reference; age and pregnancy affect interpretation.',
  },
  t3: {
    min: 80,
    max: 200,
    unit: 'ng/dL',
    source: 'standard',
    note: 'General adult total T3 reference.',
  },
  t4: {
    min: 5.0,
    max: 12.0,
    unit: 'µg/dL',
    source: 'standard',
    note: 'General adult total T4 reference.',
  },

  // ---------------- Vitamins / minerals ----------------
  vitamin_d: {
    min: 30,
    max: 80,
    unit: 'ng/mL',
    source: 'standard',
    note: '25-hydroxyvitamin D, general adult reference.',
  },
  vitamin_b12: {
    min: 200,
    max: 900,
    unit: 'pg/mL',
    source: 'standard',
    note: 'General adult reference.',
  },
  ferritin: {
    min: 20,
    max: 300,
    unit: 'ng/mL',
    source: 'standard',
    note: 'General adult reference; sex and age affect interpretation.',
  },
  calcium: {
    min: 8.5,
    max: 10.5,
    unit: 'mg/dL',
    source: 'standard',
    note: 'General adult reference (total calcium).',
  },
};

/**
 * Look up the standard reference range for a marker.
 *
 * @param markerId - Canonical marker id (e.g. 'hemoglobin', 'hdl').
 * @param profile - Optional profile; sex is used to pick sex-specific ranges.
 * @returns StandardRange or undefined when no bundled range exists.
 */
export function getStandardRange(
  markerId: string,
  profile?: Profile | null,
): StandardRange | undefined {
  const entry = STANDARD_RANGES[markerId];
  if (!entry) return undefined;

  const sex = profile?.sex ?? undefined;
  const range: StandardRange = {
    min: entry.min,
    max: entry.max,
    unit: entry.unit,
    source: 'standard',
    note: entry.note,
  };

  if (sex === 'male' || sex === 'female') {
    const sexRange = entry.sexSpecific?.[sex];
    if (sexRange) {
      if (sexRange.min !== undefined) range.min = sexRange.min;
      if (sexRange.max !== undefined) range.max = sexRange.max;
      range.note = `Adult ${sex} reference range.`;
    }
  } else if (!range.note) {
    range.note = 'General adult reference range.';
  }

  return range;
}

/** List all marker ids that have a bundled standard range. */
export function getStandardRangeMarkerIds(): string[] {
  return Object.keys(STANDARD_RANGES);
}
