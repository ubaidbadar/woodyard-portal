import { useLayoutEffect, useRef } from 'react';

/** Puts every part in the first line that still has room for it: a short one moves up beside others, so there are fewer lines. */
function fill(box: HTMLElement) {
  const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
  let left = [...box.children] as HTMLElement[];
  let order = 0;
  while (left.length) {
    let free = box.clientWidth + gap;
    const later: HTMLElement[] = [];
    for (const part of left) {
      const width = part.getBoundingClientRect().width + gap;
      // The first of a line always goes in it, even when it is wider than the box.
      if (width > free && part !== left[0]) { later.push(part); continue; }
      part.style.order = String(order++);
      free -= width;
    }
    left = later;
  }
}

/** A ref for a wrapping row (`flex flex-wrap`). It is arranged when it opens, gets another width, or its `names` change; not by a tap. */
export default function useFilledRows(names: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fill(box);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [names]);
  return ref;
}
