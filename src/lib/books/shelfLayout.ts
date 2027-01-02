/** Widths in CSS pixels shared by shelf rendering and the packing algorithm. */
export const SHELF_SPINE_WIDTH = 40;
export const SHELF_COVER_WIDTH = 132;
export const SHELF_BOOK_GAP = 8;

export function shelfBookWidth(spine: boolean, availableWidth: number): number {
  return Math.min(Math.max(1, Math.floor(availableWidth)), spine ? SHELF_SPINE_WIDTH : SHELF_COVER_WIDTH);
}

/** Pack in reading order without dropping or duplicating a book. */
export function packShelfRows<T>(
  books: readonly T[],
  availableWidth: number,
  isSpine: (book: T) => boolean,
): T[][] {
  const capacity = Math.max(1, Math.floor(availableWidth));
  const rows: T[][] = [];
  let row: T[] = [];
  let width = 0;
  for (const book of books) {
    const bookWidth = shelfBookWidth(isSpine(book), capacity);
    if (row.length && width + SHELF_BOOK_GAP + bookWidth > capacity) {
      rows.push(row);
      row = [];
      width = 0;
    }
    width += (row.length ? SHELF_BOOK_GAP : 0) + bookWidth;
    row.push(book);
  }
  if (row.length) rows.push(row);
  return rows;
}
