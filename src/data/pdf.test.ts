import { expect, it } from 'vitest';
import { picturePdf } from './pdf';

it('writes a PDF whose table points at each object', async () => {
  const blob = picturePdf(new Uint8Array([255, 216, 255, 217]), { width: 720, height: 900 }, 360, 450);
  const text = new TextDecoder('latin1').decode(await new Response(blob).arrayBuffer());
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text).toContain('/MediaBox [0 0 360 450]');
  const places = [...text.matchAll(/^(\d{10}) 00000 n /gm)].map((match) => Number(match[1]));
  expect(places.map((place, i) => text.slice(place).startsWith(`${i + 1} 0 obj`))).toEqual([true, true, true, true, true]);
  expect(text.slice(Number(/startxref\n(\d+)/.exec(text)![1])).startsWith('xref')).toBe(true);
});
