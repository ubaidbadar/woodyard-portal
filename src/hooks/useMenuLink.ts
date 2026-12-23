import type { MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { jump, position, stepsToHome } from '../utils/trail';

/**
 * The `onClick` of a main menu link. Menu pages do not pile up: Home stays underneath and one other page lies on it, so
 * Back from any of them goes Home, as in the phone app.
 */
export default function useMenuLink() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (to: string) => (event: MouseEvent) => {
    if (pathname === '/' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const home = stepsToHome();
    const back = to === '/' ? home : home - 1;
    if (back <= 0) { void navigate(to, { replace: true }); return; }
    jump.goal = position() - back;
    jump.then = to;
    void navigate(-back);
  };
}
