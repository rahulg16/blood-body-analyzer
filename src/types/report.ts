import type { ParsedMarkerCandidate, ReferenceRange } from './marker';

export type ParsedReport = {
  markers: ParsedMarkerCandidate[];
  unparsedLines: string[];
  warnings: string[];
  sourceMeta: {
    fileName?: string;
    source: 'pdf' | 'sample' | 'manual';
    extractedTextAvailable: boolean;
    pageCount?: number;
  };
};

export type ConfirmedMarker = {
  id: string;
  markerId: string;
  name: string;
  value?: number;
  rawValue?: string;
  unit?: string;
  refRange?: ReferenceRange;
  source: 'pdf' | 'sample' | 'manual';
  confidence: number;
  rawLine?: string;
};
