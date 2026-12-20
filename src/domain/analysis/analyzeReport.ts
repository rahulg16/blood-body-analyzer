/**
 * src/domain/analysis/analyzeReport.ts
 *
 * analyzeReport(markers, profile) → AnalysisResult
 *
 * Runs analyzeMarker over every confirmed marker, aggregates counts,
 * builds per-system statuses, and produces plain-language highlights and
 * an overall summary.
 *
 * Pure, deterministic, serializable — safe to run inside a Web Worker.
 */

import type { ConfirmedMarker } from '../../types/report';
import type { Profile } from '../../types/profile';
import type {
  AnalysisResult,
  MarkerAnalysis,
  SystemAnalysis,
} from '../../types/analysis';
import type { BodyPartId } from '../../types/body';

import { analyzeMarker } from './analyzeMarker';
import { getAllBodySystems } from '../body/bodySystems';
import { getBodySystem } from '../body/bodySystems';
import { aggregateSystemStatus } from '../body/systemStatus';

// ---------------------------------------------------------------------------
// Status → count key mapping
// ---------------------------------------------------------------------------

const STATUS_TO_COUNT_KEY: Record<MarkerAnalysis['status'], keyof AnalysisResult['counts']> = {
  good: 'good',
  borderline: 'borderline',
  needs_attention: 'needsAttention',
  concerning: 'concerning',
  unknown: 'unknown',
};

// ---------------------------------------------------------------------------
// Overall text builder
// ---------------------------------------------------------------------------

function buildOverallText(
  counts: AnalysisResult['counts'],
  total: number,
): string {
  if (total === 0) {
    return 'No markers were available to analyze.';
  }

  const parts: string[] = [];
  if (counts.good > 0) {
    parts.push(
      `${counts.good} ${counts.good === 1 ? 'value' : 'values'} within normal range`,
    );
  }
  if (counts.borderline > 0) {
    parts.push(
      `${counts.borderline} ${counts.borderline === 1 ? 'value' : 'values'} close to range edge`,
    );
  }
  if (counts.needsAttention > 0) {
    parts.push(
      `${counts.needsAttention} ${counts.needsAttention === 1 ? 'value' : 'values'} outside normal range`,
    );
  }
  if (counts.concerning > 0) {
    parts.push(
      `${counts.concerning} ${counts.concerning === 1 ? 'value' : 'values'} significantly outside range`,
    );
  }
  if (counts.unknown > 0) {
    parts.push(`${counts.unknown} value(s) could not be assessed`);
  }

  let summary = parts.length > 0 ? parts.join(', ') + '.' : 'No results to display.';

  if (counts.concerning > 0) {
    summary +=
      ' Please discuss significantly out-of-range results with a qualified clinician.';
  } else if (counts.needsAttention > 0) {
    summary +=
      ' Consider discussing out-of-range results at your next clinical visit.';
  }

  return summary;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * Analyze a list of confirmed markers and produce a full AnalysisResult.
 *
 * @param markers - Confirmed markers from the review step.
 * @param profile - User profile (age/sex used for sex-specific ranges).
 * @returns AnalysisResult with per-marker analyses, per-system statuses,
 *          counts, and highlights.
 */
export function analyzeReport(
  markers: ConfirmedMarker[],
  profile: Profile | null,
): AnalysisResult {
  const perMarker: MarkerAnalysis[] = markers.map((m) =>
    analyzeMarker(m, profile),
  );

  // Counts.
  const counts: AnalysisResult['counts'] = {
    good: 0,
    borderline: 0,
    needsAttention: 0,
    concerning: 0,
    unknown: 0,
  };
  for (const a of perMarker) {
    const key = STATUS_TO_COUNT_KEY[a.status];
    counts[key]++;
  }

  const total = perMarker.length;

  // Per-system aggregation.
  const systemMap = new Map<BodyPartId, MarkerAnalysis[]>();
  for (const sys of getAllBodySystems()) {
    systemMap.set(sys.id, []);
  }
  for (const a of perMarker) {
    for (const sysId of a.relatedBodyParts) {
      const list = systemMap.get(sysId);
      if (list) list.push(a);
    }
  }

  const systems: SystemAnalysis[] = [];
  for (const [sysId, analyses] of systemMap) {
    const system = getBodySystem(sysId);
    systems.push({
      bodyPartId: sysId,
      status: analyses.length === 0 ? 'no_data' : aggregateSystemStatus(analyses),
      summary:
        analyses.length === 0
          ? `${system?.name ?? sysId}: no marker data available for this system.`
          : (() => {
              let good = 0, borderline = 0, needsAttention = 0, concerning = 0, unknown = 0;
              for (const a of analyses) {
                if (a.status === 'good') good++;
                else if (a.status === 'borderline') borderline++;
                else if (a.status === 'needs_attention') needsAttention++;
                else if (a.status === 'concerning') concerning++;
                else unknown++;
              }
              if (concerning > 0) {
                return `${system?.name ?? sysId}: one or more values are significantly outside the typical range — consider discussing with a clinician.`;
              }
              if (needsAttention > 0) {
                return `${system?.name ?? sysId}: one or more values are outside the typical range — worth reviewing with a clinician.`;
              }
              if (borderline > 0) {
                return `${system?.name ?? sysId}: one or more values sit close to the edge of the typical range.`;
              }
              return `${system?.name ?? sysId}: all ${good} available value(s) are within the typical range.`;
            })(),
      markerIds: analyses.map((a) => a.markerId),
    });
  }

  // Highlights.
  const highlights: AnalysisResult['highlights'] = {
    good: perMarker
      .filter((m) => m.status === 'good')
      .map((m) => `${m.name} (${m.valueLabel}) is within the typical range.`),
    needsAttention: perMarker
      .filter(
        (m) =>
          m.status === 'needs_attention' || m.status === 'concerning',
      )
      .map((m) => `${m.name} (${m.valueLabel}) is ${m.status === 'concerning' ? 'significantly' : ''} outside the typical range.`),
  };

  const overallText = buildOverallText(counts, total);

  return {
    generatedAt: new Date().toISOString(),
    overallText,
    counts,
    markers: perMarker,
    systems,
    highlights,
  };
}
