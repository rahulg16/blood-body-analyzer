import { describe, it, expect } from 'vitest';
import {
  normalizeMarkerValue,
  getMarkerById,
  getMarkerOptions,
  getMarkerAliases,
} from './normalize';

describe('normalizeMarkerValue', () => {
  it('parses a plain decimal value', () => {
    const result = normalizeMarkerValue('14.2', 'mg/dL', 'hemoglobin');
    expect(result.value).toBe(14.2);
    expect(result.unit).toBe('mg/dL');
    expect(result.safe).toBe(true);
  });

  it('handles comma decimal (European format)', () => {
    const result = normalizeMarkerValue('13,2', 'mg/dL', 'hemoglobin');
    expect(result.value).toBe(13.2);
    expect(result.safe).toBe(true);
  });

  it('handles comparator <5', () => {
    const result = normalizeMarkerValue('< 5', 'mg/dL', 'bilirubin');
    expect(result.value).toBe(5);
    expect(result.flags).toContain('comparator');
  });

  it('handles qualitative Negative', () => {
    const result = normalizeMarkerValue('Negative', undefined, 'bilirubin');
    expect(result.value).toBeUndefined();
    expect(result.flags).toContain('qualitative');
    expect(result.text).toBe('Negative');
  });

  it('aliases mg/dl to mg/dL', () => {
    const result = normalizeMarkerValue('100', 'mg/dl', 'glucose');
    expect(result.unit).toBe('mg/dL');
  });
});

describe('markerDictionary lookups', () => {
  it('finds hemoglobin by canonical id', () => {
    const entry = getMarkerById('hemoglobin');
    expect(entry).toBeDefined();
    expect(entry?.aliases).toContain('hemoglobin');
  });

  it('returns options for a select', () => {
    const options = getMarkerOptions();
    expect(Array.isArray(options)).toBe(true);
    expect(options.length).toBeGreaterThan(0);
  });

  it('returns aliases for hemoglobin', () => {
    const aliases = getMarkerAliases('hemoglobin');
    expect(aliases).toContain('hb');
    expect(aliases).toContain('hemoglobin');
  });
});
