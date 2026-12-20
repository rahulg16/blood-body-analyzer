import { describe, it, expect } from 'vitest';
import { formatValue, formatRange, formatDate, capitalize, truncate } from './format';

describe('formatValue', () => {
  it('formats value with unit', () => {
    expect(formatValue(14.2, 'g/dL')).toBe('14.2 g/dL');
  });

  it('returns em dash for undefined', () => {
    expect(formatValue(undefined)).toBe('—');
  });
});

describe('formatRange', () => {
  it('formats min-max with unit', () => {
    expect(formatRange(11, 17, 'g/dL')).toBe('11 – 17 g/dL');
  });

  it('returns em dash when empty', () => {
    expect(formatRange(undefined, undefined)).toBe('—');
  });
});

describe('formatDate', () => {
  it('formats ISO date', () => {
    expect(formatDate('2026-12-20')).toContain('2026');
  });

  it('returns em dash for undefined', () => {
    expect(formatDate(undefined)).toBe('—');
  });
});

describe('capitalize', () => {
  it('capitalizes first letter', () => {
    expect(capitalize('hello')).toBe('Hello');
  });
});

describe('truncate', () => {
  it('truncates long text', () => {
    expect(truncate('hello world', 5)).toBe('hello…');
  });

  it('returns short text as-is', () => {
    expect(truncate('hi', 10)).toBe('hi');
  });
});
