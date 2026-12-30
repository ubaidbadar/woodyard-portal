import { expect, it } from 'vitest';
import { pagesOf } from './paper_pages';
import { picturePdf } from './pdf';

it('writes a PDF whose table points at each object', async () => {
  const page = { jpeg: new Uint8Array([255, 216, 255, 217]), pixels: { width: 720, height: 900 }, width: 360, height: 450 };
  const text = await picturePdf([page, { ...page, height: 300 }]).text();
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text).toContain('/Kids [3 0 R 6 0 R] /Count 2');
  expect(text).toContain('/MediaBox [0 0 360 450]');
  expect(text).toContain('/MediaBox [0 0 360 300]');
  const places = [...text.matchAll(/^(\d{10}) 00000 n /gm)].map((match) => Number(match[1]));
  expect(places.map((place, i) => text.slice(place).startsWith(`${i + 1} 0 obj`))).toEqual(Array(8).fill(true));
  expect(text.slice(Number(/startxref\n(\d+)/.exec(text)![1])).startsWith('xref')).toBe(true);
});

it('cuts a long paper into pages, never through a line or after a heading', () => {
  const lines = (heights: number[], heading?: number) => { let at = 0; return heights.map((height, i) => ({ top: at, bottom: (at += height), keep: i === heading })); };
  expect(pagesOf(lines([50, 50]), [200, 200])).toEqual([[0, 2]]);
  expect(pagesOf(lines([50, 50, 50, 50, 50]), [100, 150])).toEqual([[0, 2], [2, 5]]);
  // The heading goes to the next page with its first line.
  expect(pagesOf(lines([80, 20, 50, 50], 1), [100, 200])).toEqual([[0, 1], [1, 4]]);
  // A little over is not worth a page, and every line is on one of them.
  expect(pagesOf(lines([100, 20]), [100, 100], 30)).toEqual([[0, 2]]);
  const many = pagesOf(lines(Array(100).fill(40)), [300, 350], 30);
  expect(many.every(([from], i) => from === (many[i - 1]?.[1] ?? 0))).toBe(true);
  expect([many.length, many.at(-1)![1]]).toEqual([13, 100]);
  // The head of a table stands on each page.
  expect(pagesOf(lines([50, 50, 50, 50]).map((line) => ({ ...line, repeat: 30 })), [130, 130])).toEqual([[0, 2], [2, 4]]);
});
