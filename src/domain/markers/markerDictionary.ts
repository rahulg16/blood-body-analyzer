/**
 * src/domain/markers/markerDictionary.ts
 *
 * Initial v1 marker dictionary: marker names, aliases, and unit mappings.
 * Used by matchMarkers to resolve raw text to known marker types.
 *
 * Structure:
 *  - key: canonical marker name (lowercased, normalized)
 *  - value: { aliases: string[], defaultUnit?: string, typicalRange?: {min?:number, max?:number, unit?:string} }
 *
 * NOTE: This is a v1 static dictionary. Later tasks will expand it dynamically
 * from PDF reference ranges and user input.
 */

// Type for a single marker entry in the dictionary
type MarkerEntry = {
  aliases: string[]; // normalized (lowercased) aliases that map to this canonical name
  defaultUnit?: string;
  typicalRange?: {
    min?: number;
    max?: number;
    unit?: string;
  };
};

// Canonical marker entries (lowercased aliases)
const markerDictionary: Record<string, MarkerEntry> = {
  // Blood/immune
  hemoglobin: {
    aliases: ['hemoglobin', 'hb'],
    defaultUnit: 'g/dL',
    typicalRange: { min: 11, max: 17, unit: 'g/dL' },
  },
  rbc: {
    aliases: ['rbc', 'erythrocytes', 'red blood cells'],
    defaultUnit: 'million/uL',
    typicalRange: { min: 4, max: 6, unit: 'million/uL' },
  },
  hematocrit: {
    aliases: ['hematocrit', 'hct', 'pcv'],
    defaultUnit: '%',
    typicalRange: { min: 35, max: 50, unit: '%' },
  },
  wbc: {
    aliases: ['wbc', 'leukocytes', 'white blood cells'],
    defaultUnit: 'thousand/uL',
    typicalRange: { min: 4, max: 11, unit: 'thousand/uL' },
  },
  platelets: {
    aliases: ['platelets', 'plt'],
    defaultUnit: 'thousand/uL',
    typicalRange: { min: 150, max: 450, unit: 'thousand/uL' },
  },
  mcv: {
    aliases: ['mcv', 'mean corpuscular volume'],
    defaultUnit: 'fL',
    typicalRange: { min: 80, max: 100, unit: 'fL' },
  },
  mch: {
    aliases: ['mch', 'mean corpuscular hemoglobin'],
    defaultUnit: 'pg',
    typicalRange: { min: 27, max: 34, unit: 'pg' },
  },
  mchc: {
    aliases: ['mchc', 'mean corpuscular hemoglobin concentration'],
    defaultUnit: 'g/dL',
    typicalRange: { min: 32, max: 36, unit: 'g/dL' },
  },

  // Metabolic
  fasting_glucose: {
    aliases: ['fasting glucose', 'fasting glucose', 'glucose'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 70, max: 100, unit: 'mg/dL' },
  },
  hbA1c: {
    aliases: ['HbA1c', 'hb a1c', 'hemoglobin a1c', 'a1c'],
    defaultUnit: '%',
    typicalRange: { min: 4, max: 5.6, unit: '%' },
  },
  random_glucose: {
    aliases: ['random glucose', 'random blood glucose'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 70, max: 180, unit: 'mg/dL' },
  },

  // Heart/cardiovascular
  total_cholesterol: {
    aliases: ['total cholesterol', 'cholesterol', 'tc'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 120, max: 200, unit: 'mg/dL' },
  },
  ldl: {
    aliases: ['LDL', 'ldl', 'low density lipoprotein'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 60, max: 130, unit: 'mg/dL' },
  },
  hdl: {
    aliases: ['HDL', 'hdl', 'high density lipoprotein'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 40, max: 80, unit: 'mg/dL' },
  },
  triglycerides: {
    aliases: ['triglycerides', 'tg'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 50, max: 150, unit: 'mg/dL' },
  },
  vldl: {
    aliases: ['VLDL', 'vldl'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 5, max: 40, unit: 'mg/dL' },
  },
  cholesterol_ratio: {
    aliases: ['cholesterol/ratio', 'ratio', 'chol/ratio'],
    defaultUnit: '',
    typicalRange: undefined,
  },

  // Liver
  alt: {
    aliases: ['ALT', 'alt', 'alanine aminotransferase'],
    defaultUnit: 'U/L',
    typicalRange: { min: 7, max: 56, unit: 'U/L' },
  },
  ast: {
    aliases: ['AST', 'ast', 'aspartate aminotransferase'],
    defaultUnit: 'U/L',
    typicalRange: { min: 10, max: 40, unit: 'U/L' },
  },
  alp: {
    aliases: ['ALP', 'alp', 'alkaline phosphatase'],
    defaultUnit: 'U/L',
    typicalRange: { min: 30, max: 120, unit: 'U/L' },
  },
  bilirubin: {
    aliases: ['Bilirubin', 'bilirubin', 'bill'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 0.1, max: 1.2, unit: 'mg/dL' },
  },
  ggt: {
    aliases: ['GGT', 'ggt', 'gamma-glutamyl transferase'],
    defaultUnit: 'U/L',
    typicalRange: { min: 0, max: 30, unit: 'U/L' },
  },
  albumin: {
    aliases: ['albumin', 'alb'],
    defaultUnit: 'g/dL',
    typicalRange: { min: 3.5, max: 5.0, unit: 'g/dL' },
  },
  total_protein: {
    aliases: ['total protein', 'total protein', 'tp'],
    defaultUnit: 'g/dL',
    typicalRange: { min: 6.0, max: 8.5, unit: 'g/dL' },
  },

  // Kidneys
  creatinine: {
    aliases: ['creatinine', 'creat'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 0.6, max: 1.3, unit: 'mg/dL' },
  },
  bun: {
    aliases: ['BUN', 'bun', 'urea nitrogen'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 7, max: 20, unit: 'mg/dL' },
  },
  uric_acid: {
    aliases: ['uric acid', 'uric', 'ua'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 3.5, max: 7.2, unit: 'mg/dL' },
  },
  egfr: {
    aliases: ['eGFR', 'egfr'],
    defaultUnit: 'mL/min/1.73m2',
    typicalRange: { min: 60, max: 120, unit: 'mL/min/1.73m2' },
  },
  sodium: {
    aliases: ['sodium', 'na'],
    defaultUnit: 'mEq/L',
    typicalRange: { min: 135, max: 145, unit: 'mEq/L' },
  },
  potassium: {
    aliases: ['potassium', 'k'],
    defaultUnit: 'mEq/L',
    typicalRange: { min: 3.5, max: 5.0, unit: 'mEq/L' },
  },
  chloride: {
    aliases: ['chloride', 'cl'],
    defaultUnit: 'mEq/L',
    typicalRange: { min: 98, max: 106, unit: 'mEq/L' },
  },

  // Thyroid
  tsh: {
    aliases: ['TSH', 'tsh', 'thyroid stimulating hormone'],
    defaultUnit: 'uIU/mL',
    typicalRange: { min: 0.4, max: 4.0, unit: 'uIU/mL' },
  },
  t3: {
    aliases: ['T3', 't3', 'triiodothyronine'],
    defaultUnit: 'ng/dL',
    typicalRange: { min: 80, max: 200, unit: 'ng/dL' },
  },
  t4: {
    aliases: ['T4', 't4', 'thyroxine'],
    defaultUnit: 'µg/dL',
    typicalRange: { min: 5.0, max: 12.0, unit: 'µg/dL' },
  },

  // Vitamins/minerals
  vitamin_d: {
    aliases: ['Vitamin D', 'vitamin d', '25-OH-D'],
    defaultUnit: 'ng/mL',
    typicalRange: { min: 30, max: 80, unit: 'ng/mL' },
  },
  vitamin_b12: {
    aliases: ['Vitamin B12', 'vitamin b12', 'b12'],
    defaultUnit: 'pg/mL',
    typicalRange: { min: 200, max: 900, unit: 'pg/mL' },
  },
  ferritin: {
    aliases: ['Ferritin', 'ferritin', 'ferritin'],
    defaultUnit: 'ng/mL',
    typicalRange: { min: 20, max: 300, unit: 'ng/mL' },
  },
  calcium: {
    aliases: ['Calcium', 'calcium', 'ca'],
    defaultUnit: 'mg/dL',
    typicalRange: { min: 8.5, max: 10.5, unit: 'mg/dL' },
  },
};

// Helper: normalize a string for dictionary lookup
// - lower case
// - strip non-alphanumeric except spaces/hyphens
// - collapse whitespace
function normalizeToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Look up a normalized token in the dictionary
function lookupMarker(normalized: string): MarkerEntry | undefined {
  return markerDictionary[normalized];
}

// Look up a marker entry by its canonical id (dictionary key).
function getMarkerById(markerId: string): MarkerEntry | undefined {
  return markerDictionary[markerId];
}

// All entries with their canonical id, useful for select lists.
function getMarkerEntries(): Array<{ id: string; entry: MarkerEntry }> {
  return Object.entries(markerDictionary).map(([id, entry]) => ({ id, entry }));
}

// Options for a Mantine Select of markers.
function getMarkerOptions(): Array<{ value: string; label: string }> {
  return getMarkerEntries().map(({ id }) => ({
    value: id,
    label: id
      .replace(/_/g, ' ')
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' '),
  }));
}

// Aliases accepted for a canonical marker id (empty array when unknown).
function getMarkerAliases(markerId: string): string[] {
  return markerDictionary[markerId]?.aliases ?? [];
}

// Display label for a canonical marker id.
function markerLabel(markerId: string): string {
  return getMarkerOptions().find((o) => o.value === markerId)?.label ?? markerId;
}

// Get the canonical marker name from a raw token
function findMarker(raw: string): { canonical: string | null; entry: MarkerEntry | null } {
  const normalized = normalizeToken(raw);
  const entry = lookupMarker(normalized);
  if (entry) {
    return { canonical: normalized, entry };
  }
  // Also try partial matches: e.g., "hemoglobin" token might appear as part of "Hemoglobin "
  for (const [key, val] of Object.entries(markerDictionary)) {
    if (val.aliases.some((a) => a.startsWith(normalized) || normalized.startsWith(a))) {
      return { canonical: key, entry: val };
    }
  }
  return { canonical: null, entry: null };
}

export type { MarkerEntry };

export {
  findMarker,
  lookupMarker,
  normalizeToken,
  markerDictionary,
  getMarkerById,
  getMarkerEntries,
  getMarkerOptions,
  getMarkerAliases,
  markerLabel,
};