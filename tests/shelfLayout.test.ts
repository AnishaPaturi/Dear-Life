import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { packShelfRows, shelfBookWidth, SHELF_BOOK_GAP } from '../src/lib/books/shelfLayout';

describe('responsive library shelves', () => {
  const books = Array.from({ length: 267 }, (_, id) => ({ id, spine: id % 3 !== 0 }));
  const check = (width: number, source = books) => {
    const rows = packShelfRows(source, width, book => book.spine);
    assert.deepEqual(rows.flat(), source);
    for (const row of rows) {
      assert.ok(row.length > 0);
      assert.ok(row.reduce((sum, book) => sum + shelfBookWidth(book.spine, width), 0)
        + (row.length - 1) * SHELF_BOOK_GAP <= width);
    }
    return rows;
  };
  it('keeps every book exactly once and fits the available width on mobile and desktop', () => {
    const mobile = check(260);
    const desktop = check(1024);
    assert.ok(mobile.length > desktop.length);
    assert.ok(desktop.length > 1);
    check(320);
    check(375);
    check(768);
  });
  it('reflows when a spine is opened as a cover', () => {
    const source = Array.from({ length: 6 }, (_, id) => ({ id, spine: true }));
    assert.equal(check(280, source).length, 1);
    const opened = source.map(book => book.id === 3 ? { ...book, spine: false } : book);
    assert.equal(check(280, opened).length, 2);
  });
  it('handles an empty or very narrow filtered shelf', () => {
    assert.deepEqual(packShelfRows([], 280, () => true), []);
    const rows = check(80);
    assert.ok(rows.length > 0);
  });
});
