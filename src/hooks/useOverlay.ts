import { useEffect, useRef, useState, useEffectEvent } from 'react';

const openOverlayIds: symbol[] = [];
let scrollLockCount = 0;
let previousBodyOverflow = '';

function lockBodyScroll() {
  if (typeof document === 'undefined') return;

  if (scrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  scrollLockCount += 1;
}

function unlockBodyScroll() {
  if (typeof document === 'undefined') return;

  scrollLockCount = Math.max(0, scrollLockCount - 1);

  if (scrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow;
    previousBodyOverflow = '';
  }
}

function removeOverlay(overlayId: symbol) {
  const overlayIndex = openOverlayIds.lastIndexOf(overlayId);
  if (overlayIndex !== -1) {
    openOverlayIds.splice(overlayIndex, 1);
  }
}

export function useOverlay(isOpen: boolean, onClose: () => void) {
  // Synchronously mounted in client environment, avoiding artificial double-render lag
  const [mounted, setMounted] = useState(() => typeof window !== 'undefined');
  const overlayIdRef = useRef<symbol | null>(null);

  if (!overlayIdRef.current) {
    overlayIdRef.current = Symbol('overlay');
  }

  const handleClose = useEffectEvent(() => {
    onClose();
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const overlayId = overlayIdRef.current!;
    openOverlayIds.push(overlayId);
    lockBodyScroll();

    const handleKeyDown = (event: KeyboardEvent) => {
      const topmostOverlayId = openOverlayIds.at(-1);

      if (event.key === 'Escape' && topmostOverlayId === overlayId) {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      removeOverlay(overlayId);
      unlockBodyScroll();
    };
  }, [isOpen]);

  return { mounted };
}
