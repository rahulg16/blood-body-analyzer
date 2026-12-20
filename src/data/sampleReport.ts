/**
 * src/data/sampleReport.ts
 *
 * Fallback sample report dataset used when no PDF is provided or as a
 * demonstration data source for the Review step.
 *
 * This is a v1 static dataset representing a typical complete blood count
 (CBC) with metabolic and lipid panel markers.  Values are realistic but
 * example-only; not derived from any real patient.
 *
 * Structure matches the PDF-extracted line format: "MARKER VALUE UNIT".
 * Each entry is a ConfirmedMarker-compatible shape that the main thread
 * can use to pre-populate the Review UI when the user clicks "Sample Report".
 */

// Canonical marker names (matching the dictionary keys)
type SampleMarker = {
  name: string;
  value?: number;
  unit?: string;
  rawValue?: string;
  refRange?: {
    min?: number;
    max?: number;
    unit?: string;
    text?: string;
  };
};

// A sample CBC + metabolic + lipid panel report
const sampleMarkers: SampleMarker[] = [
  // Blood/immune
  { name: 'Hemoglobin', value: 14.2, unit: 'g/dL', rawValue: '14.2 g/dL', refRange: { min: 11, max: 17, unit: 'g/dL' } },
  { name: 'RBC', value: 5.1, unit: 'million/uL', rawValue: '5.1 million/uL', refRange: { min: 4, max: 6, unit: 'million/uL' } },
  { name: 'Hematocrit', value: 42, unit: '%', rawValue: '42%', refRange: { min: 35, max: 50, unit: '%' } },
  { name: 'WBC', value: 6.8, unit: 'thousand/uL', rawValue: '6.8 thousand/uL', refRange: { min: 4, max: 11, unit: 'thousand/uL' } },
  { name: 'Platelets', value: 250, unit: 'thousand/uL', rawValue: '250 thousand/uL', refRange: { min: 150, max: 450, unit: 'thousand/uL' } },
  { name: 'MCV', value: 84, unit: 'fL', rawValue: '84 fL', refRange: { min: 80, max: 100, unit: 'fL' } },
  { name: 'MCH', value: 28, unit: 'pg', rawValue: '28 pg', refRange: { min: 27, max: 34, unit: 'pg' } },
  { name: 'MCHC', value: 34, unit: 'g/dL', rawValue: '34 g/dL', refRange: { min: 32, max: 36, unit: 'g/dL' } },

  // Metabolic
  { name: 'Fasting Glucose', value: 92, unit: 'mg/dL', rawValue: '92 mg/dL', refRange: { min: 70, max: 100, unit: 'mg/dL' } },
  { name: 'HbA1c', value: 5.3, unit: '%', rawValue: '5.3%', refRange: { min: 4, max: 5.6, unit: '%' } },

  // Heart/cardiovascular
  { name: 'Total Cholesterol', value: 185, unit: 'mg/dL', rawValue: '185 mg/dL', refRange: { min: 120, max: 200, unit: 'mg/dL' } },
  { name: 'LDL', value: 110, unit: 'mg/dL', rawValue: '110 mg/dL', refRange: { min: 60, max: 130, unit: 'mg/dL' } },
  { name: 'HDL', value: 55, unit: 'mg/dL', rawValue: '55 mg/dL', refRange: { min: 40, max: 80, unit: 'mg/dL' } },
  { name: 'Triglycerides', value: 140, unit: 'mg/dL', rawValue: '140 mg/dL', refRange: { min: 50, max: 150, unit: 'mg/dL' } },

  // Liver
  { name: 'ALT', value: 22, unit: 'U/L', rawValue: '22 U/L', refRange: { min: 7, max: 56, unit: 'U/L' } },
  { name: 'AST', value: 20, unit: 'U/L', rawValue: '20 U/L', refRange: { min: 10, max: 40, unit: 'U/L' } },
  { name: 'ALP', value: 85, unit: 'U/L', rawValue: '85 U/L', refRange: { min: 30, max: 120, unit: 'U/L' } },
  { name: 'Bilirubin', value: 0.7, unit: 'mg/dL', rawValue: '0.7 mg/dL', refRange: { min: 0.1, max: 1.2, unit: 'mg/dL' } },
  { name: 'GGT', value: 18, unit: 'U/L', rawValue: '18 U/L', refRange: { min: 0, max: 30, unit: 'U/L' } },
  { name: 'Albumin', value: 4.3, unit: 'g/dL', rawValue: '4.3 g/dL', refRange: { min: 3.5, max: 5.0, unit: 'g/dL' } },
  { name: 'Total Protein', value: 7.1, unit: 'g/dL', rawValue: '7.1 g/dL', refRange: { min: 6.0, max: 8.5, unit: 'g/dL' } },

  // Kidneys
  { name: 'Creatinine', value: 1.1, unit: 'mg/dL', rawValue: '1.1 mg/dL', refRange: { min: 0.6, max: 1.3, unit: 'mg/dL' } },
  { name: 'BUN', value: 16, unit: 'mg/dL', rawValue: '16 mg/dL', refRange: { min: 7, max: 20, unit: 'mg/dL' } },
  { name: 'Uric Acid', value: 5.2, unit: 'mg/dL', rawValue: '5.2 mg/dL', refRange: { min: 3.5, max: 7.2, unit: 'mg/dL' } },
  { name: 'eGFR', value: 95, unit: 'mL/min/1.73m2', rawValue: '95 mL/min/1.73m2', refRange: { min: 60, max: 120, unit: 'mL/min/1.73m2' } },

  // Thyroid
  { name: 'TSH', value: 2.1, unit: 'uIU/mL', rawValue: '2.1 uIU/mL', refRange: { min: 0.4, max: 4.0, unit: 'uIU/mL' } },

  // Vitamins/minerals
  { name: 'Vitamin D', value: 42, unit: 'ng/mL', rawValue: '42 ng/mL', refRange: { min: 30, max: 80, unit: 'ng/mL' } },
  { name: 'Calcium', value: 9.5, unit: 'mg/dL', rawValue: '9.5 mg/dL', refRange: { min: 8.5, max: 10.5, unit: 'mg/dL' } },
];

export type { SampleMarker };

// Export a pre-built ParsedReport compatible with the worker response shape.
// We create minimal ParsedMarkerCandidate entries from the sample data.
import type { ParsedReport } from '../types/report';
import type { ParsedMarkerCandidate } from '../types/marker';

export function createSampleParsedReport(): ParsedReport {
  const markers: ParsedMarkerCandidate[] = sampleMarkers.map((m, idx) => ({
    id: `sample-marker-${idx}`,
    markerId: m.name.toLowerCase().replace(/\s+/g, '_'),
    name: m.name,
    rawValue: m.rawValue,
    value: m.value,
    unit: m.unit,
    refRange: m.refRange
      ? {
          min: m.refRange.min,
          max: m.refRange.max,
          unit: m.refRange.unit,
          source: 'standard' as const,
        }
      : undefined,
    rawLine: `${m.name} ${m.rawValue || ''}`.trim(),
    page: 1,
    confidence: 0.9,
    reasons: ['sample data'],
  }));

  return {
    markers,
    unparsedLines: [],
    warnings: ['Using bundled sample report data.'],
    sourceMeta: {
      fileName: 'sample.pdf',
      source: 'sample' as const,
      extractedTextAvailable: true,
      pageCount: 1,
    },
  };
}

export default sampleMarkers;