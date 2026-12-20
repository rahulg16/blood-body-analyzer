import { describe, it, expect } from 'vitest';
import { getPdfjsWorkerUrl } from './pdfjsConfig';

describe('getPdfjsWorkerUrl', () => {
  it('returns a valid absolute URL string', () => {
    const url = getPdfjsWorkerUrl();
    expect(typeof url).toBe('string');
    expect(url.startsWith('http://') || url.startsWith('https://')).toBe(true);
  });

  it('resolves to the pdfjs-dist worker module path', () => {
    const url = getPdfjsWorkerUrl();
    expect(url).toContain('pdf.worker.mjs');
  });

  it('returns a consistent URL across calls', () => {
    const url1 = getPdfjsWorkerUrl();
    const url2 = getPdfjsWorkerUrl();
    expect(url1).toBe(url2);
  });
});
