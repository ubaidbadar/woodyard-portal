/** One piece of a paper that is never cut in two. `keep`: a heading stays with what follows. `repeat`: the head of its table, which stands on top of every page. */
export interface Piece { top: number; bottom: number; keep?: boolean; repeat?: number }

/**
 * Which pieces go on which page, as [from, to). `room` is what a page holds: the first one, and the ones after it. The last few pieces
 * stay with the rest when they need no more than `spare` extra, rather than on a page of their own. The phone app does the same (PdfPhone.kt).
 */
export function pagesOf(pieces: Piece[], room: [first: number, next: number], spare = 0): [number, number][] {
  const end = pieces.at(-1)?.bottom ?? 0;
  const pages: [number, number][] = [];
  let from = 0;
  for (let i = 1; i < pieces.length; i++) {
    const top = pieces[from]!.top - (pieces[from]!.repeat ?? 0);
    const holds = room[pages.length ? 1 : 0];
    if (pieces[i]!.bottom - top <= holds || end - top <= holds + spare) continue;
    let to = i;
    while (to - 1 > from && pieces[to - 1]!.keep) to--;
    pages.push([from, to]);
    from = i = to;
  }
  return [...pages, [from, pieces.length]];
}
