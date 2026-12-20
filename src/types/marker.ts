export type MarkerStatus =
  | 'good'
  | 'borderline'
  | 'needs_attention'
  | 'concerning'
  | 'unknown';

export type RangeSource = 'pdf' | 'standard' | 'manual' | 'unknown';

export type ReferenceRange = {
  min?: number;
  max?: number;
  unit?: string;
  /** For non-numeric ranges such as "Negative" or "< 5". */
  text?: string;
  source: RangeSource;
};

export type ParsedMarkerCandidate = {
  id: string;
  markerId?: string;
  name: string;
  rawValue?: string;
  value?: number;
  unit?: string;
  refRange?: ReferenceRange;
  rawLine: string;
  page?: number;
  confidence: number;
  reasons?: string[];
};
