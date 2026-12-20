import type { BodyPartId, BodySystemStatus } from './body';
import type { MarkerStatus, RangeSource } from './marker';
import type { Profile } from './profile';
import type { ConfirmedMarker } from './report';

export type MarkerAnalysis = {
  markerId: string;
  name: string;
  status: MarkerStatus;
  direction?: 'low' | 'high' | 'normal' | 'unknown';
  valueLabel: string;
  rangeLabel: string;
  rangeSource: RangeSource;
  shortMeaning: string;
  detailMeaning: string;
  whatMayMean: string;
  suggestions: string[];
  relatedBodyParts: BodyPartId[];
};

export type SystemAnalysis = {
  bodyPartId: BodyPartId;
  status: BodySystemStatus;
  summary: string;
  markerIds: string[];
};

export type AnalysisResult = {
  generatedAt: string;
  overallText: string;
  counts: {
    good: number;
    borderline: number;
    needsAttention: number;
    concerning: number;
    unknown: number;
  };
  markers: MarkerAnalysis[];
  systems: SystemAnalysis[];
  highlights: {
    good: string[];
    needsAttention: string[];
  };
};

/** Persisted, serializable record. Never includes the raw PDF blob. */
export type SavedAnalysis = {
  id: string;
  createdAt: string;
  updatedAt: string;
  profile: Profile;
  reportMeta: {
    fileName?: string;
    reportDate?: string;
    source: 'pdf' | 'sample' | 'manual';
  };
  markers: ConfirmedMarker[];
  analysis: AnalysisResult;
};
