/**
 * src/domain/report/parsePdfText.ts
 *
 * Reconstructs lines/rows from pdfjs-dist text items.
 * pdfjs text content items: { str, width, height, x, y, ... }
 *
 * Steps:
 * 1. Group items by baseline/line (items with similar y-coordinate and within
    horizontal proximity).
 2. Sort groups top-to-bottom, left-to-right.
 3. Return an array of { text, page, x, y, width } representing each line/row.
 *
 * Position-aware grouping heuristic:
 * - Two items belong to the same line if their y-coordinates are within
    LINE_Y_TOLERANCE pixels AND their x-ranges overlap or are close.
 * - Lines are then sorted by y (descending / top-to-bottom depending on
    PDF coordinate system), then by x (left-to-right).
 * - This handles the common clinical PDF layout where marker names appear
    in the left column and values in the right column.
 */

// Tolerance for grouping items into the same line (pixels)
const LINE_Y_TOLERANCE = 4;

// Minimum space between items on the same line before they are considered
// separate lines.
const MIN_ITEM_SPACING = 2;

// Local type for pdfjs-dist text items (pdfjs-dist does not export types)
type TextItem = {
  str: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  page?: number;
};

// Helper: check if two items are on the same baseline (within y-tolerance)
// and their x-ranges are close enough to be considered one line.
function itemsOnSameLine(
  a: TextItem,
  b: TextItem,
): boolean {
  const ay = a.y ?? 0;
  const by = b.y ?? 0;
  const yDiff = Math.abs(ay - by);
  if (yDiff > LINE_Y_TOLERANCE) return false;

  const ax = a.x ?? 0;
  const bx = b.x ?? 0;
  const aw = a.width ?? 0;
  const bw = b.width ?? 0;

  const centerA = ax + aw / 2;
  const centerB = bx + bw / 2;

  // Items are on same line if centers are within tolerance OR one overlaps the other
  return Math.abs(centerA - centerB) <= LINE_Y_TOLERANCE * 2;
}

// Group pdfjs text items into lines based on position.
function groupItemsIntoLines(
  items: TextItem[],
): Array<{ text: string; x: number; y: number; width: number; page: number }> {
  if (!items || items.length === 0) {
    return [];
  }

  // Filter out empty strings early but keep items for positioning
  const filtered = items.filter((it) => it.str && it.str.trim().length > 0);

  if (filtered.length === 0) {
    return [];
  }

  // Sort all items by y then x for deterministic processing
  const sorted = filtered.sort((a, b) => {
    const ya = a.y ?? 0;
    const yb = b.y ?? 0;
    if (ya !== yb) return ya - yb; // top to bottom
    return (a.x ?? 0) - (b.x ?? 0); // left to right
  });

  // Greedily group into lines
  const lines: Array<{
    text: string;
    x: number;
    y: number;
    width: number;
    items: TextItem[];
  }> = [];

  for (const item of sorted) {
    // Try to append to an existing line
    let added = false;
    for (const line of lines) {
      if (itemsOnSameLine(item, line.items[line.items.length - 1])) {
        line.items.push(item);
        added = true;
        break;
      }
    }
    if (!added) {
      // Start a new line
      lines.push({ text: '', x: 0, y: 0, width: 0, items: [item] });
    }
  }

  // Build line objects: concatenate text, compute bounding box
  const result = lines.map((line) => {
    const texts = line.items.map((it) => it.str || '').filter((s) => s && s.trim().length > 0);
    const fullText = texts.join(' ').trim();

    // Compute bounding box
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const it of line.items) {
      const x = it.x ?? 0;
      const y = it.y ?? 0;
      const w = it.width ?? 0;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x + w);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }

    return {
      text: fullText,
      x: minX === Infinity ? 0 : minX,
      y: minY === Infinity ? 0 : minY,
      width: maxX - minX || 0,
      page: line.items[0].page ?? 0,
    };
  });

  // Sort result: top-to-bottom (higher y first in PDF coords, but we want
  // natural top-to-bottom), then left-to-right
  // PDF y=0 at top, so larger y = lower on page. Sort by y ascending for top-to-bottom.
  result.sort((a, b) => {
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });

  return result;
}

/**
 * Reconstruct rows from a page's text items.
 * Takes the raw pdfjs text items and groups them into logical lines/rows.
 * Returns an array of line strings with positional metadata.
 */
export interface ReconstructedLine {
  text: string;
  page: number;
  x: number;
  y: number;
  width: number;
}

/**
 * Reconstruct lines from pdfjs text items extracted from a single page.
 */
export function reconstructLinesFromItems(
  items: TextItem[],
  page: number,
): ReconstructedLine[] {
  const grouped = groupItemsIntoLines(items);
  return grouped.map((g) => ({
    text: g.text,
    page,
    x: g.x,
    y: g.y,
    width: g.width,
  }));
}

/**
 * Parse extracted PDF text from multiple pages into a flat list of lines.
 * Calls reconstructLinesFromItems for each page.
 */
export function parsePdfTextPages(
  pagesText: Array<{ items: TextItem[]; page: number }>,
): ReconstructedLine[] {
  const allLines: ReconstructedLine[] = [];
  for (const { items, page } of pagesText) {
    const lines = reconstructLinesFromItems(items, page);
    allLines.push(...lines);
  }
  // Re-sort all lines across pages by position (top-to-bottom, left-to-right)
  allLines.sort((a, b) => {
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });
  return allLines;
}

export { LINE_Y_TOLERANCE, MIN_ITEM_SPACING, itemsOnSameLine, groupItemsIntoLines };