import type { KeyboardEvent } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * For a keydown handled on a container: the element focus should wrap to when this Tab press
 * would move focus out of the container, otherwise null.
 */
export function getTabWrapTarget(event: KeyboardEvent<HTMLElement>): HTMLElement | null {
  if (event.key !== 'Tab') return null;

  const container = event.currentTarget;
  const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = focusable[0] ?? container;
  const last = focusable.at(-1) ?? container;
  const active = document.activeElement;

  if (event.shiftKey) return active === first || active === container ? last : null;
  return active === last ? first : null;
}
