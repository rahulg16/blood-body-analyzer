import { describe, it, expect } from 'vitest';
import { analyzeMarker } from './analyzeMarker';
import { analyzeReport } from './analyzeReport';
import type { ConfirmedMarker } from '../../../types/report';

const baseMarker: ConfirmedMarker = {
  id: 'm1',
  markerId: 'hemoglobin',
  name: 'Hemoglobin',
  value: 14.2,
  unit: 'g/dL',
  refRange: { min: 11, max: 17, unit: 'g/dL', source: 'standard' },
  source: 'standard',
  confidence: 0.9,
};

describe('analyzeMarker', () => {
  it('classifies a normal value as good', () => {
    const result = analyzeMarker(baseMarker, null);
    expect(result.status).toBe('good');
    expect(result.direction).toBe('normal');
  });

  it('classifies a very low value as concerning', () => {
    const result = analyzeMarker({ ...baseMarker, value: 9 }, null);
    expect(result.status).toBe('concerning');
    expect(result.direction).toBe('low');
  });

  it('classifies a very high value as concerning', () => {
    const result = analyzeMarker({ ...baseMarker, value: 19 }, null);
    expect(result.status).toBe('concerning');
    expect(result.direction).toBe('high');
  });

  it('returns unknown for missing value', () => {
    const result = analyzeMarker({ ...baseMarker, value: undefined }, null);
    expect(result.status).toBe('unknown');
  });

  it('includes related body parts', () => {
    const result = analyzeMarker(baseMarker, null);
    expect(result.relatedBodyParts).toContain('blood');
  });
});

describe('analyzeReport', () => {
  const markers: ConfirmedMarker[] = [
    { ...baseMarker, markerId: 'hemoglobin', id: 'm1' },
    {
      ...baseMarker,
      markerId: 'glucose',
      id: 'm2',
      name: 'Fasting Glucose',
      value: 92,
      unit: 'mg/dL',
      refRange: { min: 70, max: 100, unit: 'mg/dL', source: 'standard' },
    },
    {
      ...baseMarker,
      markerId: 'ldl',
      id: 'm3',
      name: 'LDL',
      value: 160,
      unit: 'mg/dL',
      refRange: { min: 60, max: 130, unit: 'mg/dL', source: 'standard' },
    },
  ];

  it('produces counts that sum to marker count', () => {
    const result = analyzeReport(markers, null);
    const total =
      result.counts.good +
      result.counts.borderline +
      result.counts.needsAttention +
      result.counts.concerning +
      result.counts.unknown;
    expect(total).toBe(markers.length);
  });

  it('classifies high LDL as concerning', () => {
    const result = analyzeReport(markers, null);
    const ldlResult = result.markers.find((m) => m.markerId === 'ldl');
    expect(ldlResult?.status).toBe('concerning');
    expect(ldlResult?.direction).toBe('high');
  });

  it('aggregates per-system status', () => {
    const result = analyzeReport(markers, null);
    const heart = result.systems.find((s) => s.bodyPartId === 'heart');
    expect(heart?.status).toBe('concerning');
  });

  it('includes overall text and highlights', () => {
    const result = analyzeReport(markers, null);
    expect(result.overallText).toBeDefined();
    expect(Array.isArray(result.highlights.good)).toBe(true);
    expect(Array.isArray(result.highlights.needsAttention)).toBe(true);
  });
});
