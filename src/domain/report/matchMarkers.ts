/**
 * src/domain/report/matchMarkers.ts
 *
 * Core marker-matching logic executed inside the Web Worker.
 *
 * Responsibilities:
 * 1. Accept an array of raw text lines from parsed PDF + a marker dictionary.
 * 2. For each line, attempt to identify the marker name, extract its value,
    unit, and reference range.
 3. Produce a ParsedMarkerCandidate for each successfully matched line.
 4. Flag unparsed lines (non-numeric qualitative, unknown markers) with
    low confidence rather than crashing.
 5. Detect duplicate/near-duplicate marker rows and merge them, flagging
    the duplication as a warning.
 *
 * Output format: an array of { candidate, reason?, isDuplicate?: boolean }.
 * The caller (buildReport) maps these into ParsedMarkerCandidate[].
 */

import type {
  MarkerEntry,
  MarkerDictionary,
} from '../markers/markerDictionary';
import type {
  ParsedMarkerCandidate,
  ReferenceRange,
  RangeSource,
} from '../types/report';

// Type for the raw result of matching one line
type MatchResult =
  | { candidate: ParsedMarkerCandidate; isDuplicate: boolean }
  | { unparsedLine: string; reason: string; confidence: number };

// ---- Value/range extraction helpers ----

/**
 * Extract a numeric value from a string fragment.
 * Returns the number or null if not found.
 */
function extractNumericValue(fragment: string): number | null {
  // Match numbers including decimals, negatives, and ranges like "13-17"
  // Patterns: "13.5", "-5.7", "13-17", "<200", ">5.7"
  const superRange = fragment.match(/^(<?\s*|>\s*)\s*([0-9]*\.?[0-9]+)\s*$/);
  if (superRange) {
    const op = superRange[1] as '<' | '>' | undefined;
    const val = parseFloat(superRange[2]);
    if (isNaN(val)) return null;

    // For strict single-value extraction with a comparator, return the value
    // and note the operator. Callers can decide how to handle.
    return val;
  }

  // Try to extract a range "13-17"
  const rangeMatch = fragment.match(/^(\d+-(\d+|\d+\.?\d*))\s*$/);
  if (rangeMatch) {
    return parseFloat(rangeMatch[1]);
  }

  // Plain number (int or decimal)
  const plainNum = fragment.match(/^([0-9]*\.?[0-9]+)\s*$/);
  if (plainNum) {
    return parseFloat(plainNum[1]);
  }

  return null;
}

/**
 * Extract a unit string from the tail of a fragment.
 * e.g. "13.5 mg/dL" -> "mg/dL", ">5.7" -> ""
 */
function extractUnitFromFragment(fragment: string): string {
  // Remove leading < > prefixes first
  let clean = fragment.replace(/^[<>\s]+/, '').trim();

  // Match unit patterns at the end: word possibly with slash or dash
  // e.g. "mg/dL", "U/L", "g/dL", "ng/mL", "pg/mL", "%", "fL"
  const unitMatch = clean.match(
    /^(.+?)\s*([a-zA-Z\/\\%-]+)\s*$/,
  );

  if (unitMatch) {
    const potentialUnit = unitMatch[2].trim();
    // Whitelist likely units to avoid grabbing stray words
    const validUnits = [
      'mg/dL',
      'mg/dl',
      'U/L',
        'iu/L',
      'g/dL',
      'g/dl',
      'pg/mL',
      'ng/mL',
      '%',
      'fL',
      'pL',
      'mEq/L',
      'mmol/L',
      'copies/mL',
      'cells/uL',
    ];
    const normalized = potentialUnit.toLowerCase();
    if (
      validUnits.some((u) => u.toLowerCase() === normalized) ||
      /^[a-z]\/[a-z]/.test(potentialUnit) ||
      potentialUnit.endsWith('/L') ||
      potentialUnit.endsWith('/dL')
    ) {
      return potentialUnit;
    }
    // If not in whitelist, fall through to return empty
    return '';
  }

  // Check if the entire fragment is a known unit-only token
  const justUnit = clean.toLowerCase().trim();
  const unitOnly = ['%', 'fL', 'pg/mL', 'ng/mL', 'uIU/mL', 'mg/dL'].includes(
    justUnit,
  );
  if (unitOnly) {
    return justUnit;
  }

  return '';
}

/**
 * Extract a reference range from a fragment.
 * Handles formats: <200, >5.7, 13-17, 70-100, and plain text like "Normal".
 */
function extractReferenceRange(
  fragment: string,
): { min?: number; max?: number; unit?: string; text?: string } | null {
  const trimmed = fragment.trim();

  // Qualitative labels: "Normal", "Abnormal", "High", "Low"
  const qualitative = /^(normal|abnormal|high|low)$/i.test(trimmed);
  if (qualitative) {
    return { text: trimmed };
  }

  // Range "13-17"
  const rangeMatch = trimmed.match(/^(\d+\.?\d*)\s*-\s*(\d+\.?\d*)\s*$/);
  if (rangeMatch) {
    return {
      min: parseFloat(rangeMatch[1]),
      max: parseFloat(rangeMatch[2]),
    };
  }

  // Comparator range "<200" or ">5.7"
  const compMatch = trimmed.match(/^([<>=])\s*(\d+\.?\d*)\s*$/);
  if (compMatch) {
    const op = compMatch[1] as '<' | '>' | '=';
    const val = parseFloat(compMatch[2]);
    if (isNaN(val)) return null;
    // Return as a unidirectional range with text representation
    const unitMatch = trimmed.match(/\s*([a-zA-Z\/\\%-]+)\s*$/i);
    const unit = unitMatch ? unitMatch[1] : undefined;
    return {
      text: trimmed,
      min: op === '<' ? undefined : val,
      max: op === '>' ? undefined : val,
      unit,
    };
  }

  // Plain numeric range "70-100"
  const plainRange = trimmed.match(/^(\d+\.?\d*)\s*-\s*(\d+\.?\d*)\s*$/);
  if (plainRange) {
    return {
      min: parseFloat(plainRange[1]),
      max: parseFloat(plainRange[2]),
    };
  }

  return null;
}

// ---- Main matching function ----

/**
 * Match markers against a dictionary of known markers.
 * For each line, attempt to:
 *  1. Find a matching marker name from the dictionary.
 *  2. Extract a numeric value and unit from the line.
 *  3. Extract a reference range if present.
 *  4. Assign a confidence score and reason strings.
 *
 * Handles:
 *   - Alias matching (canonical names + alternative spellings/abbreviations)
 *   - Range formats: 13-17, <200, >5.7, 70-100
 *   - Non-numeric qualitative results (e.g. "Negative", "Positive") ->
         low-confidence/unparsed
 *   - Duplicate/near-duplicate row detection and merging
 *
 * @param lines - Array of raw text lines from PDF extraction
 * @param dictionary - Marker dictionary for alias resolution
 * @returns Array of match results: candidates or unparsed flags
 */
export function matchMarkers(
  lines: string[],
  dictionary: MarkerDictionary,
): Array<{
  candidate?: ParsedMarkerCandidate;
  unparsedLine?: string;
  reason?: string;
  confidence: number;
  isDuplicate?: boolean;
}> {
  const results: Array<{
    candidate?: ParsedMarkerCandidate;
    unparsedLine?: string;
    reason?: string;
    confidence: number;
    isDuplicate?: boolean;
  }> = [];

  // Track seen marker names (case-insensitive) to detect duplicates
  const seenCanonicals = new Set<string>();

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      // Skip empty lines
      results.push({
        unparsedLine: trimmed,
        reason: 'empty line',
        confidence: 0,
        isDuplicate: false,
      });
      continue;
    }

    // Step 1: Tokenize the line - take the first word as the potential marker name
    // and the rest as value/unit/range text.
    const tokens = trimmed.split(/\s+/);
    const firstToken = tokens[0];
    const rest = tokens.slice(1).join(' ');

    // Step 2: Look up the first token in the marker dictionary
    const { canonical, entry } = findMarker(firstToken);

    if (!entry) {
      // Unknown marker - low confidence, flag as unparsed
      results.push({
        unparsedLine: trimmed,
        reason: `unknown marker: "${firstToken}"`,
        confidence: 0.1,
        isDuplicate: false,
      });
      continue;
    }

    // Step 3: Extract value, unit, and range from the rest of the line
    let rawValue: string | undefined;
    let value: number | undefined;
    let unit: string | undefined;
    let refRange: ReferenceRange | undefined;

    // Try to extract value/unit from the rest of the line
    const restFragment = rest || trimmed;

    // Try to split value + unit: the last token that looks like a unit
    // is treated as the unit, preceding tokens as the value.
    // This is a heuristic; real PDF layouts may vary.

    // Heuristic: join everything, then try patterns
    // Pattern: "<value> <unit>" at the end, or just "<value>"
    const valueAndUnit = extractValueUnit(
      restFragment,
      entry.defaultUnit,
    );

    rawValue = valueAndUnit.rawValue;
    value = valueAndUnit.value;
    unit = valueAndUnit.unit;

    // Step 4: Extract reference range from the raw line or remaining text
    const rangeFragment = valueAndUnit.remainingFragment;
    if (rangeFragment) {
      const range = extractReferenceRange(rangeFragment);
      if (range) {
        if (range.text) {
          // Qualitative result
          refRange = {
            min: undefined,
            max: undefined,
            unit: undefined,
            text: range.text,
          };
        } else if (range.min !== undefined || range.max !== undefined) {
          refRange = {
            min: range.min,
            max: range.max,
            unit: range.unit,
            text: undefined,
          };
        }
      }
    }

    // Step 5: Build the candidate
    const candidate: ParsedMarkerCandidate = {
      id: `marker-temp-${Math.random().toString(36).slice(2, 11)}`,
      markerId: canonical,
      name: canonical,
      rawValue: rawValue,
      value,
      unit,
      refRange,
      rawLine: trimmed,
      page: 0, // will be set by caller
      confidence: 0.8, // base confidence for dictionary-matched markers
      reasons: [],
    };

    // Adjust confidence based on what we found
    const reasons: string[] = [];

    // If no numeric value extracted but we have a dictionary match,
    // it might be qualitative -> lower confidence
    if (value === undefined && !rangeFragment) {
      candidate.confidence = 0.3;
      reasons.push('no numeric value extracted; may be qualitative');
    }

    // If unit was detected, note it
    if (unit) {
      candidate.unit = unit;
      reasons.push('unit detected');
    }

    // If reference range found, note it
    if (refRange) {
      candidate.refRange = refRange;
      reasons.push('reference range extracted');
    }

    // Duplicate detection: check if we've already seen this canonical marker
    const canonicalLower = canonical.toLowerCase();
    const alreadySeen = seenCanonicals.has(canonicalLower);

    if (alreadySeen) {
      candidate.reasons?.push('duplicate marker row');
      results.push({
        candidate,
        reason: 'duplicate marker row',
        confidence: 0.4, // lower confidence for duplicates
        isDuplicate: true,
      });
      seenCanonicals.add(canonicalLower); // ensure only one entry per canonical
      continue;
    }

    seenCanonicals.add(canonicalLower);

    candidate.reasons = reasons;

    results.push({
      candidate,
      reason: reasons.length > 0 ? reasons.join(', ') : undefined,
      confidence: candidate.confidence,
      isDuplicate: false,
    });
  }

  return results;
}

/**
 * Heuristically extract value, unit, and remaining fragment from a text fragment.
 * Also returns a flag if the fragment appears to be purely qualitative.
 */
function extractValueUnit(
  fragment: string,
  defaultUnit?: string,
): {
  rawValue: string | undefined;
  value: number | undefined;
  unit: string | undefined;
  remainingFragment: string;
} {
  const trimmed = fragment.trim();

  if (trimmed.length === 0) {
    return { rawValue: undefined, value: undefined, unit: undefined, remainingFragment: '' };
  }

  // Try pattern: "<number> <unit>" at end
  // e.g. "13.5 mg/dL", ">5.7 U/L", "13-17 fL"
  const valueUnitPattern = trimmed.match(
    /^(<?\s*|>\s*)?\s*([0-9]*\.?[0-9]+)\s*([a-zA-Z\/\\%-]+\s*)?$/i,
  );

  if (valueUnitPattern) {
    const val = parseFloat(valueUnitPattern[2]);
    const potentialUnit = (valueUnitPattern[3] || '').trim();
    const unit =
      potentialUnit ||
      (defaultUnit && !/^[a-z]/.test(defaultUnit.toLowerCase())
        ? defaultUnit
        : undefined);

    // Check if there's leftover after value+unit
    const afterMatch = trimmed.match(
      /^[^0-9]*([0-9]*\.?[0-9]+)\s*[a-zA-Z\/\\%-]*\s*(.*)$/i,
    );
    const remaining = afterMatch
      ? afterMatch[1].trim()
      : '';

    return {
      rawValue: trimmed,
      value: isNaN(val) ? undefined : val,
      unit: unit || undefined,
      remainingFragment: remaining || trimmed,
    };
  }

  // No numeric value found - treat entire fragment as qualitative
  const qualitativeMatch = trimmed.match(/^([a-zA-Z\s]+)\s*$/);
  if (qualitativeMatch) {
    return {
      rawValue: trimmed,
      value: undefined,
      unit: undefined,
      remainingFragment: trimmed,
    };
  }

  // Plain text without numbers
  return {
    rawValue: trimmed,
    value: undefined,
    unit: undefined,
    remainingFragment: trimmed,
  };
}

// Export the types and helper used by buildReport
export type { MatchResult, extractValueUnit, extractReferenceRange };