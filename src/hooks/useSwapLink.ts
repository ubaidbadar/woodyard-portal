import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import { previousPath } from '../utils/trail';

/** Props for a link between two pages that stand side by side, such as Log in and Create account, so they do not pile up. */
export default function useSwapLink() {
  const navigate = useNavigate();
  // The trail is read at the click: while a page is being drawn it still tells of the one before.
  return (to: string) => ({
    onClick: (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const before = previousPath();
      if (before === to) void navigate(-1); else void navigate(to, { replace: before !== null });
    },
  });
}
