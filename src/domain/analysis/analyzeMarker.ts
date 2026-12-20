/**
 * src/domain/analysis/analyzeMarker.ts
 *
 * analyzeMarker(marker, profile) → MarkerAnalysis
 *
 * Pure, deterministic analysis of a single confirmed marker:
 *   1. Choose range source: PDF ref range > bundled standard > manual ref > none
 *   2. Check unit compatibility with the chosen range
 *   3. Classify status: good / borderline / needs_attention / concerning / unknown
 *   4. Direction: low / high / normal / unknown
 *   5. Attach plain-English meaning + suggestions + related body parts
 *
 * No DOM, no worker, no IndexedDB dependencies. All outputs serializable.
 */

import type { ConfirmedMarker } from '../../types/report';
import type { MarkerAnalysis } from '../../types/analysis';
import type { Profile } from '../../types/profile';
import type { RangeSource, ReferenceRange, MarkerStatus } from '../../types/marker';

import { getStandardRange } from '../markers/markerStandards';
import { getMarkerExplanation } from '../markers/markerExplanations';
import { getMarkerSystems } from '../body/markerToSystemMap';
import { areUnitsCompatible } from '../markers/normalize';
import { recommendationsForStatus } from './recommendations';

// ---------------------------------------------------------------------------
// Classification thresholds
// ---------------------------------------------------------------------------

/** Fraction of range width beyond which an out-of-range value is "concerning". */
const CONCERNING_GAP_FRACTION = 0.5;

/** Fraction of range width within which an in-range value is "borderline". */
const BORDERLINE_EDGE_FRACTION = 0.15;

/** Minimum absolute gap treated as "clearly out of range" for narrow ranges. */
const MIN_CONCERNING_GAP = 0.5;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pickRangeSource(
  marker: ConfirmedMarker,
  profile: Profile | null | undefined,
): { range: ReferenceRange | undefined; source: RangeSource } {
  // 1. PDF-supplied range wins.
  if (
    marker.refRange?.source === 'pdf' &&
    (marker.refRange.min !== undefined || marker.refRange.max !== undefined)
  ) {
    return { range: marker.refRange, source: 'pdf' };
  }

  // 2. Bundled standard range (sex-aware when profile.sex is known).
  const standard = getStandardRange(marker.markerId, profile ?? undefined);
  if (standard && (standard.min !== undefined || standard.max !== undefined)) {
    return {
      range: {
        min: standard.min,
        max: standard.max,
        unit: standard.unit,
        text: standard.note,
        source: 'standard',
      },
      source: 'standard',
    };
  }

  // 3. Manual / user-supplied range.
  if (marker.refRange && marker.refRange.source === 'manual') {
    return { range: marker.refRange, source: 'manual' };
  }

  // 4. No usable range.
  return { range: undefined, source: 'unknown' };
}

type Direction = 'low' | 'high' | 'normal' | 'unknown';

function classifyStatus(
  value: number,
  range: ReferenceRange,
): { status: MarkerStatus; direction: Direction } {
  const { min, max } = range;
  const hasMin = min !== undefined;
  const hasMax = max !== undefined;

  // Single-bound ranges.
  if (hasMin && !hasMax) {
    if (value < min!) {
      return { status: 'needs_attention', direction: 'low' };
    }
    return { status: 'good', direction: 'normal' };
  }
  if (hasMax && !hasMin) {
    if (value > max!) {
      return { status: 'needs_attention', direction: 'high' };
    }
    return { status: 'good', direction: 'normal' };
  }

  // Two-sided range.
  if (hasMin && hasMax) {
    const minV = min!;
    const maxV = max!;
    const width = maxV - minV;

    if (value < minV) {
      const gap = minV - value;
      const gapFraction = width > 0 ? gap / width : gap;
      const concerning =
        gapFraction > CONCERNING_GAP_FRACTION || gap > MIN_CONCERNING_GAP;
      return {
        status: concerning ? 'concerning' : 'needs_attention',
        direction: 'low',
      };
    }
    if (value > maxV) {
      const gap = value - maxV;
      const gapFraction = width > 0 ? gap / width : gap;
      const concerning =
        gapFraction > CONCERNING_GAP_FRACTION || gap > MIN_CONCERNING_GAP;
      return {
        status: concerning ? 'concerning' : 'needs_attention',
        direction: 'high',
      };
    }

    // Inside range — check proximity to edges for borderline.
    const distanceToEdge = Math.min(value - minV, maxV - value);
    const edgeFraction = width > 0 ? distanceToEdge / width : 1;
    if (edgeFraction < BORDERLINE_EDGE_FRACTION) {
      return { status: 'borderline', direction: 'normal' };
    }
    return { status: 'good', direction: 'normal' };
  }

  // No numeric bounds at all.
  return { status: 'unknown', direction: 'unknown' };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Analyze a single confirmed marker against the best available reference
 * range and the user's profile context.
 */
export function analyzeMarker(marker: ConfirmedMarker, profile: Profile | null): MarkerAnalysis {
  const { range, source: rangeSource } = pickRangeSource(marker, profile);

  const rangeLabel =
    range?.min !== undefined || range?.max !== undefined
      ? `${range.min ?? '–'} – ${range.max ?? '–'}${range.unit ? ` ${range.unit}` : ''}`
      : '—';

  const explanation = getMarkerExplanation(marker.markerId);
  const relatedBodyParts = getMarkerSystems(marker.markerId);
  const unitLabel = marker.unit ? ` ${marker.unit}` : '';

  // No numeric value → unknown.
  if (marker.value === undefined) {
    return {
      markerId: marker.markerId,
      name: marker.name,
      status: 'unknown',
      direction: 'unknown',
      valueLabel: '—',
      rangeLabel,
      rangeSource,
      shortMeaning: explanation?.short ?? marker.name,
      detailMeaning: explanation?.long ?? 'No value recorded for this marker.',
      whatMayMean:
        'No numeric value was provided, so this marker cannot be assessed against a reference range.',
      suggestions: recommendationsForStatus('unknown', relatedBodyParts[0] ?? undefined),
      relatedBodyParts,
    };
  }

  // No usable range → unknown.
  if (!range || (range.min === undefined && range.max === undefined && !range.text)) {
    return {
      markerId: marker.markerId,
      name: marker.name,
      status: 'unknown',
      direction: 'unknown',
      valueLabel: `${marker.value}${unitLabel}`.trim(),
      rangeLabel: range?.text ?? '—',
      rangeSource,
      shortMeaning: explanation?.short ?? marker.name,
      detailMeaning: explanation?.long ?? 'No reference range is available for this marker.',
      whatMayMean:
        'Without a reference range, the value cannot be classified as good or out of range. A clinician can interpret it in context.',
      suggestions: recommendationsForStatus('unknown', relatedBodyParts[0] ?? undefined),
      relatedBodyParts,
    };
  }

  // Qualitative (text-only) range → unknown.
  if (range.text && range.min === undefined && range.max === undefined) {
    return {
      markerId: marker.markerId,
      name: marker.name,
      status: 'unknown',
      direction: 'unknown',
      valueLabel: `${marker.value}${unitLabel}`.trim(),
      rangeLabel: range.text,
      rangeSource,
      shortMeaning: explanation?.short ?? marker.name,
      detailMeaning: explanation?.long ?? 'This marker uses a qualitative reference (for example "Negative" or "Positive"), so a numeric comparison is not possible.',
      whatMayMean:
        'The result is qualitative rather than numeric; reference-text comparison is not supported.',
      suggestions: recommendationsForStatus('unknown', relatedBodyParts[0] ?? undefined),
      relatedBodyParts,
    };
  }

  // Unit compatibility check.
  const unitsCompatible =
    !range.unit || !marker.unit || areUnitsCompatible(marker.unit, range.unit);

  if (!unitsCompatible) {
    return {
      markerId: marker.markerId,
      name: marker.name,
      status: 'unknown',
      direction: 'unknown',
      valueLabel: `${marker.value}${unitLabel}`.trim(),
      rangeLabel,
      rangeSource,
      shortMeaning: explanation?.short ?? marker.name,
      detailMeaning: explanation?.long ?? 'Unit mismatch — value and reference range use different units.',
      whatMayMean:
        `The value is recorded in ${marker.unit} but the reference range is in ${range.unit}. Units must match before a comparison is meaningful.`,
      suggestions: recommendationsForStatus('unknown', relatedBodyParts[0] ?? undefined),
      relatedBodyParts,
    };
  }

  // Numeric classification.
  const { status, direction } = classifyStatus(marker.value, range);

  const suggestions = recommendationsForStatus(status, relatedBodyParts[0] ?? undefined);

  let whatMayMean: string;
  if (status === 'good') {
    whatMayMean = `${marker.name} is within the typical reference range.`;
  } else if (status === 'borderline') {
    whatMayMean = `${marker.name} sits close to the edge of the typical range. It may be normal for you, but is worth noting.`;
  } else if (direction === 'low') {
    whatMayMean = explanation
      ? explanation.whatLowMayMean
      : `${marker.name} is below the typical range.`;
  } else {
    whatMayMean = explanation
      ? explanation.whatHighMayMean
      : `${marker.name} is above the typical range.`;
  }

  const valueLabel = `${marker.value}${unitLabel}`.trim();

  return {
    markerId: marker.markerId,
    name: marker.name,
    status,
    direction,
    valueLabel,
    rangeLabel,
    rangeSource,
    shortMeaning: explanation?.short ?? marker.name,
    detailMeaning: explanation?.long ?? 'No detailed explanation available.',
    whatMayMean,
    suggestions,
    relatedBodyParts,
  };
}
