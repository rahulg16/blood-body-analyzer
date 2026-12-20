/**
 * src/domain/markers/normalize.ts
 *
 * Pure value/unit normalization for blood-marker rows.
 *
 * Used by:
 *  - the report worker (matching / parsing) to coerce extracted text,
 *  - the review UI (editing) to validate and flag corrected values.
 *
 * No DOM, no worker, no IndexedDB dependencies. All outputs are plain
 * data, safe to move across a worker boundary.
 */

import type { RangeSource, ReferenceRange } from '../../types/marker';
import { markerDictionary, type MarkerEntry } from './markerDictionary';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Kinds of transformations / concerns raised while normalizing a value. */
export type NormalizationFlag =
  | 'comma-decimal'
  | 'unit-alias'
  | 'qualitative'
  | 'comparator'
  | 'unknown-unit'
  | 'unsafe';

/** Result of normalizing a single marker value + unit. */
export interface NormalizeMarkerValueResult {
  /** Parsed numeric value, or `undefined` for qualitative / empty input. */
  value: number | undefined;
  /** Canonical unit (e.g. `mg/dL`), or `undefined` when none could be determined. */
  unit: string | undefined;
  /** The original, unmodified raw input string. */
  rawValue: string;
  /** Qualitative or comparator text, e.g. `Negative`, `< 5`, `Positive`. */
  text: string | undefined;
  /** Transformations that were applied (empty means none). */
  flags: NormalizationFlag[];
  /** Whether the conversion is safe to store and pass to analysis. */
  safe: boolean;
  /** Human-readable warning when the value needs the user's attention. */
  warning: string | undefined;
  /** True when the row should be flagged for user review. */
  needsReview: boolean;
}

// ---------------------------------------------------------------------------
// Unit alias map
// ---------------------------------------------------------------------------

// Keys are lowercased with spaces, dots, slashes and hyphens stripped:
//   "mg/dL" -> "mgdl", "MG/DL" -> "mgdl", "g/dL" -> "gdl"
const UNIT_ALIASES: Record<string, string> = {
  mgdl: 'mg/dL',
  gdl: 'g/dL',
  ul: 'U/L',
  iuml: 'uIU/mL',
  ngml: 'ng/mL',
  pgml: 'pg/mL',
  mmoll: 'mmol/L',
  meql: 'mEq/L',
  mlmin173m2: 'mL/min/1.73m2',
  fl: 'fL',
  pg: 'pg',
  '%': '%',
  percent: '%',
};

/** Lowercase and strip punctuation/whitespace so alias lookup is forgiving. */
function canonicalizeUnitKey(unit: string): string {
  return unit.toLowerCase().replace(/[\s.\-/]+/g, '');
}

/**
 * Canonicalize a unit string.
 * - Returns the canonical unit when a known alias matches.
 * - Otherwise returns the input as-is (user-supplied units are preserved).
 */
export function normalizeUnit(unit: string): {
  canonical: string;
  aliased: boolean;
} {
  const key = canonicalizeUnitKey(unit);
  const canonical = UNIT_ALIASES[key] ?? unit;
  return { canonical, aliased: canonical !== unit };
}

/** True when two unit strings refer to the same canonical unit. */
export function areUnitsCompatible(a?: string | null, b?: string | null): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return canonicalizeUnitKey(a) === canonicalizeUnitKey(b);
}

// ---------------------------------------------------------------------------
// Value parsing
// ---------------------------------------------------------------------------

function parseDecimal(text: string): number | undefined {
  const value = parseFloat(text);
  return Number.isFinite(value) ? value : undefined;
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Normalize a single marker value + unit.
 *
 * @param raw - Raw value text from the PDF or user input (e.g. `13,2`, `13.2`, `< 5`, `Negative`).
 * @param unit - Raw unit text (e.g. `mg/dl`, `MG/DL`, `U/l`).
 * @param markerId - Canonical marker id, used to look up the expected/default unit.
 */
export function normalizeMarkerValue(
  raw?: string | null,
  unit?: string | null,
  markerId?: string | null,
): NormalizeMarkerValueResult {
  const rawValue = raw ?? '';
  const trimmed = rawValue.trim();

  const emptyResult: NormalizeMarkerValueResult = {
    value: undefined,
    unit: undefined,
    rawValue,
    text: undefined,
    flags: [],
    safe: true,
    warning: undefined,
    needsReview: false,
  };

  // Empty input is not unsafe; callers decide whether a missing value needs review.
  if (trimmed.length === 0) {
    return emptyResult;
  }

  // ---- Qualitative results: Negative / Positive / Normal / Abnormal / High / Low ----
  const qualitative = /^(negative|positive|normal|abnormal|high|low)$/i.test(trimmed);
  if (qualitative) {
    return {
      ...emptyResult,
      text: capitalize(trimmed),
      flags: ['qualitative'],
      safe: true,
      needsReview: true,
    };
  }

  // ---- Comparator ranges: < 5, >200, >= 7, <= 9 ----
  const comparator = trimmed.match(/^(<=|>=|<|>)\s*(\d[\d.,]*)\s*$/);
  if (comparator) {
    const boundary = parseDecimal(comparator[2].replace(/,/g, '.'));
    return {
      ...emptyResult,
      text: trimmed,
      value: boundary,
      flags: boundary === undefined ? ['unsafe'] : ['comparator'],
      safe: boundary !== undefined,
      needsReview: true,
      warning: boundary === undefined ? `Could not parse comparison value "${trimmed}".` : undefined,
    };
  }

  // ---- Numeric values, with comma-decimal handling ----
  let numericText = trimmed;
  let commaConverted = false;

  if (/,/.test(trimmed)) {
    if (!/\./.test(trimmed)) {
      // "13,2" (decimal comma, no period) -> treat comma as decimal separator.
      numericText = trimmed.replace(/,/g, '.');
      commaConverted = true;
    } else {
      // "1,234.5" (both comma and period) -> treat comma as thousands separator.
      numericText = trimmed.replace(/,/g, '');
    }
  }

  const value = parseDecimal(numericText);
  if (value === undefined) {
    return {
      ...emptyResult,
      flags: ['unsafe'],
      safe: false,
      needsReview: true,
      warning: `Could not parse numeric value "${trimmed}".`,
    };
  }

  // ---- Unit normalization + expected-unit check for the marker ----
  let canonicalUnit: string | undefined;
  let unitAliased = false;
  let unitMismatch = false;

  if (unit && unit.trim().length > 0) {
    const { canonical, aliased } = normalizeUnit(unit.trim());
    canonicalUnit = canonical;
    unitAliased = aliased;

    const expected = markerDictionary[markerId ?? '']?.defaultUnit;
    if (expected && canonicalUnit && canonicalizeUnitKey(canonicalUnit) !== canonicalizeUnitKey(expected)) {
      unitMismatch = true;
    }
  }

  const flags: NormalizationFlag[] = [];
  if (commaConverted) flags.push('comma-decimal');
  if (unitAliased) flags.push('unit-alias');
  if (unitMismatch) flags.push('unknown-unit');

  return {
    value,
    unit: canonicalUnit,
    rawValue,
    text: undefined,
    flags,
    safe: true,
    warning: unitMismatch
      ? `Unit "${unit}" differs from the expected unit for this marker.`
      : undefined,
    needsReview: flags.length > 0,
  };
}

// ---------------------------------------------------------------------------
// Reference ranges
// ---------------------------------------------------------------------------

/**
 * Parse a free-text reference range into numeric bounds or qualitative text.
 * Handles `<200`, `>5.7`, `13-17`, `70 – 100`, and plain words.
 */
export function parseReferenceRangeText(text: string): {
  min?: number;
  max?: number;
  text?: string;
} | null {
  const t = text.trim();
  if (!t) return null;

  // Comparator: "<200", ">5.7", ">= 7", "<= 9"
  const comp = t.match(/^(<=|>=|<|>)\s*(\d+(?:\.\d+)?)\s*$/);
  if (comp) {
    const value = parseFloat(comp[2]);
    const op = comp[1];
    return {
      text: t,
      min: op === '<' || op === '<=' ? undefined : value,
      max: op === '>' || op === '>=' ? value : undefined,
    };
  }

  // Numeric span: "13-17", "70 – 100"
  const span = t.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\s*$/);
  if (span) {
    return { min: parseFloat(span[1]), max: parseFloat(span[2]) };
  }

  // Anything else is treated as qualitative text.
  return { text: t };
}

/**
 * Build a ReferenceRange from editable review input.
 * @param source - `pdf` | `standard` | `manual` | `unknown`
 */
export function buildReferenceRange(
  text: string | undefined,
  unit: string | undefined,
  source: RangeSource = 'manual',
): ReferenceRange | undefined {
  if (!text) return undefined;
  const parsed = parseReferenceRangeText(text);
  if (!parsed) return undefined;
  return {
    min: parsed.min,
    max: parsed.max,
    unit: unit || undefined,
    text: parsed.text,
    source,
  };
}

/** Validate a reference range (e.g. min must not exceed max). */
export function validateReferenceRange(range?: ReferenceRange): {
  valid: boolean;
  warning?: string;
} {
  if (!range) return { valid: true };
  if (range.min !== undefined && range.max !== undefined && range.min > range.max) {
    return { valid: false, warning: 'Range minimum is greater than maximum.' };
  }
  return { valid: true };
}

// ---------------------------------------------------------------------------
// Dictionary lookup helpers (re-exported with richer signatures)
// ---------------------------------------------------------------------------

/** Look up a marker entry by canonical id. */
export function getMarkerById(markerId: string): MarkerEntry | undefined {
  return markerDictionary[markerId];
}

/** All dictionary entries with their canonical id, for select lists. */
export function getMarkerEntries(): Array<{ id: string; entry: MarkerEntry }> {
  return Object.entries(markerDictionary).map(([id, entry]) => ({ id, entry }));
}

/** Options for a Mantine Select of markers: { value: canonicalId, label: display name }. */
export function getMarkerOptions(): Array<{ value: string; label: string }> {
  return getMarkerEntries().map(({ id }) => ({
    value: id,
    label: id
      .replace(/_/g, ' ')
      .split(' ')
      .map((word) => capitalize(word))
      .join(' '),
  }));
}

/** Aliases accepted for a canonical marker id (empty array when unknown). */
export function getMarkerAliases(markerId: string): string[] {
  return markerDictionary[markerId]?.aliases ?? [];
}

/** Display label for a canonical marker id. */
export function markerLabel(markerId: string): string {
  return getMarkerOptions().find((o) => o.value === markerId)?.label ?? markerId;
}

// Types are exported inline above (`export interface` / `export type`).
