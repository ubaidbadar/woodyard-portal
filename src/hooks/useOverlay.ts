import { useEffect, useRef, useState } from 'react';

const openOverlayIds: symbol[] = [];
let scrollLockCount = 0;
let previousBodyOverflow = '';

function lockBodyScroll() {
  if (scrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  scrollLockCount += 1;
}

function unlockBodyScroll() {
  scrollLockCount = Math.max(0, scrollLockCount - 1);

  if (scrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow;
    previousBodyOverflow = '';
  }
}

function removeOverlay(overlayId: symbol) {
  const overlayIndex = openOverlayIds.lastIndexOf(overlayId);
  if (overlayIndex !== -1) openOverlayIds.splice(overlayIndex, 1);
}

export function useOverlay(isOpen: boolean, onClose: () => void) {
  const [mounted, setMounted] = useState(false);
  const overlayIdRef = useRef(Symbol('overlay'));
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const overlayId = overlayIdRef.current;
    openOverlayIds.push(overlayId);
    lockBodyScroll();

    const handleKeyDown = (event: KeyboardEvent) => {
      const topmostOverlayId = openOverlayIds.at(-1);

      if (event.key === 'Escape' && topmostOverlayId === overlayId) {
        onCloseRef.current();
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
