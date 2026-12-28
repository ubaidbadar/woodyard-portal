import type { MouseEvent } from 'react';

/** An ordinary press, not one that opens a new tab or window; the browser is told to leave it to us. */
export function plainPress(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  event.preventDefault();
  return true;
}
