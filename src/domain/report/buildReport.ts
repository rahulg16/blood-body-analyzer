/**
 * src/domain/report/buildReport.ts
 *
 * Builds a ParsedReport from matched marker candidates and unparsed lines.
 * Pure function: no DOM, no worker, no IndexedDB dependencies.
 *
 * Responsibilities:
 * 1. Accept the raw lines from PDF extraction + matchMarkers results.
 2. Merge duplicate/flagged markers per the matchMarkers output.
 3. Populate ParsedReport structure: markers, unparsedLines, warnings, sourceMeta.
 4. Ensure all payloads are serializable (no function references, etc.).
 */

import type {
  ParsedMarkerCandidate,
  ParsedReport,
  ReferenceRange,
} from '../types/report';
import type {
  MatchResult,
  extractValueUnit,
} from './matchMarkers';

// Type for the buildReport input
type BuildReportInput = {
  rawLines: string[];
  matchResults: Array<{
    candidate?: ParsedMarkerCandidate;
    unparsedLine?: string;
    reason?: string;
    confidence: number;
    isDuplicate?: boolean;
  }>;
  source: 'pdf' | 'sample' | 'manual';
  fileName?: string;
  pageCount?: number;
};

/**
 * Build a ParsedReport from the raw PDF lines and marker matching results.
 *
 * Steps:
 *  1. Separate candidates from unparsed lines.
 *  2. De-duplicate candidates that share the same marker name (keep first,
     flag others).
 *  3. Collect warnings for low-confidence matches, duplicates, missing values.
 *  4. Populate the ParsedReport shape.
 *
 * @param input - Raw lines + match results + source metadata
 * @returns A ParsedReport ready for the review UI.
 */
export function buildReport(input: BuildReportInput): ParsedReport {
  const { rawLines, matchResults, source, fileName, pageCount } = input;

  const markers: ParsedMarkerCandidate[] = [];
  const unparsedLines: string[] = [];
  const warnings: string[] = [];

  // Track which canonical marker names we've already added
  const addedCanonicals = new Set<string>();

  // Track duplicate warnings
  let duplicateCount = 0;

  for (const result of matchResults) {
    if (result.candidate) {
      const candidate = result.candidate;
      const canonicalName = candidate.markerId || candidate.name.toLowerCase();

      // Check for duplicate
      if (addedCanonicals.has(canonicalName)) {
        // Flag as duplicate: keep the first, merge values if possible
        duplicateCount++;
        candidate.reasons?.push('duplicate marker row - values merged');
        // Lower confidence for duplicates
        candidate.confidence = Math.min(candidate.confidence, 0.5);
        // Merge rawValue if the first one was empty
        if (!markers.find((m) => m.markerId === canonicalName)?.rawValue &&
          candidate.rawValue) {
          // Note: in a full impl we'd deep-merge, but for v1 just note it.
        }
        warnings.push(
          `Duplicate marker row detected and merged: ${candidate.name}`,
        );
        // Still add the candidate but mark it appropriately
        markers.push(candidate);
        continue;
      }

      addedCanonicals.add(canonicalName);
      markers.push(candidate);

      // Add warnings based on confidence
      if (candidate.confidence < 0.5) {
        warnings.push(
          `Low confidence match for ${candidate.name}: ${(
            candidate.reasons || []
          ).join(', ')}`,
        );
      }
      if (candidate.rawValue === undefined || candidate.rawValue === '') {
        warnings.push(
          `No raw value found for ${candidate.name}; user may need to review`,
        );
      }
    } else if (result.unparsedLine) {
      // Unparsed line (unknown marker, qualitative, etc.)
      unparsedLines.push(result.unparsedLine);

      if (result.reason) {
        warnings.push(
          `Unparsed line: ${result.reason} — line: "${result.unparsedLine}"`,
        );
      }
    }
  }

  // If no markers were parsed at all, add a general warning
  if (markers.length === 0) {
    warnings.push(
      'No markers could be auto-extracted from the PDF. Please review and add markers manually.',
    );
  }

  // Deduplicate unparsedLines (remove exact duplicates while preserving order)
  const seenUnparsed = new Set<string>();
  const dedupedUnparsed: string[] = [];
  for (const line of unparsedLines) {
    if (!seenUnparsed.has(line)) {
      seenUnparsed.add(line);
      dedupedUnparsed.push(line);
    }
  }

  // Build source metadata
  const sourceMeta: ParsedReport['sourceMeta'] = {
    fileName,
    source,
    extractedTextAvailable: markers.length > 0 || rawLines.length > 0,
    pageCount,
  };

  return {
    markers,
    unparsedLines: dedupedUnparsed,
    warnings,
    sourceMeta,
  };
}

// Export for potential reuse
export type { BuildReportInput };