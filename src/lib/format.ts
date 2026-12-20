/**
 * Formatting helpers used across the app.
 * Pure functions — no DOM or framework dependencies.
 */

/** Format a numeric value with its unit for display. */
export function formatValue(value: number | undefined, unit?: string): string {
  if (value === undefined || value === null) {
    return '—';
  }
  return unit ? `${value} ${unit}` : String(value);
}

/** Format a reference range for display. */
export function formatRange(min?: number, max?: number, unit?: string): string {
  if (min === undefined && max === undefined) {
    return '—';
  }
  const parts: string[] = [];
  if (min !== undefined) parts.push(String(min));
  if (max !== undefined) parts.push(String(max));
  const range = parts.join(' – ');
  return unit ? `${range} ${unit}` : range;
}

/** Format a date (ISO string) to a readable local string. */
export function formatDate(isoDate?: string): string {
  if (!isoDate) return '—';
  try {
    return new Date(isoDate).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

/** Capitalize the first letter of a string. */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/** Truncate text with ellipsis if it exceeds max length. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}
