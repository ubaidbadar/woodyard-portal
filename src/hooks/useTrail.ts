import { useLayoutEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { jump, position, record } from '../utils/trail';

/** Once, at the top of the app: notes each page and finishes a jump back. */
export default function useTrail() {
  const location = useLocation();
  const how = useNavigationType();
  const navigate = useNavigate();
  useLayoutEffect(() => {
    record(location.key, location.pathname, how);
    // A pop-up's left-over entry is skipped by overlayHistory, which brings us here again.
    if (jump.goal === null || how !== 'POP' || (window.history.state as { overlay?: string } | null)?.overlay) return;
    // Such left-over entries also make a jump land short of its goal.
    if (position() > jump.goal) { void navigate(-1); return; }
    const then = jump.then;
    jump.goal = null;
    if (then && then !== location.pathname) void navigate(then, { replace: true });
  }, [location, how, navigate]);
}
