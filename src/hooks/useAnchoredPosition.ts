import { useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

export interface Position {
  top: number;
  left: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Returns viewport coordinates for the floating element, or null to leave it hidden. */
export type Placement = (anchor: DOMRect, floating: Size) => Position | null;

// Coordinates must snap: an inherited `transition-property: all` would otherwise animate the
// element in from its unplaced spot and make it trail behind the anchor while scrolling.
const PLACED: CSSProperties = { position: 'fixed', transitionProperty: 'none' };
// Transparent rather than `visibility: hidden` so content can take focus (e.g. autoFocus) before it is placed.
const UNPLACED: CSSProperties = { ...PLACED, top: 0, left: 0, opacity: 0, pointerEvents: 'none' };

/**
 * Positions a `position: fixed` element (usually portaled) next to an anchor,
 * and keeps it anchored while the page scrolls or resizes.
 */
export function useAnchoredPosition<
  Anchor extends HTMLElement = HTMLElement,
  Floating extends HTMLElement = HTMLDivElement,
>(isOpen: boolean, place: Placement) {
  const anchorRef = useRef<Anchor>(null);
  const floatingRef = useRef<Floating>(null);
  const [position, setPosition] = useState<Position | null>(null);

  const update = useEffectEvent(() => {
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    if (!anchor || !floating) return;

    setPosition(
      place(anchor.getBoundingClientRect(), {
        width: floating.offsetWidth,
        height: floating.offsetHeight,
      }),
    );
  });

  useLayoutEffect(() => {
    if (!isOpen) return;

    const handleChange = () => update();
    handleChange();
    window.addEventListener('resize', handleChange);
    window.addEventListener('scroll', handleChange, true);

    return () => {
      window.removeEventListener('resize', handleChange);
      window.removeEventListener('scroll', handleChange, true);
    };
  }, [isOpen]);

  const isPositioned = isOpen && position !== null;
  const floatingStyle: CSSProperties = isPositioned ? { ...PLACED, ...position } : UNPLACED;

  return { anchorRef, floatingRef, floatingStyle, isPositioned };
}
