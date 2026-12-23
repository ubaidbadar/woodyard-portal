import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cameBack } from '../../utils/trail';

/**
 * On a login address while logged in. Right after logging in, the app takes this page's place; coming back to it with
 * Back goes on past it instead, so Back from Home leaves as expected.
 */
export default function PastLogin({ to }: { to: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!cameBack()) { void navigate(to, { replace: true }); return; }
    void navigate(-1);
    // Nothing there to go to: open the app after all.
    const timer = window.setTimeout(() => void navigate(to, { replace: true }), 500);
    return () => window.clearTimeout(timer);
  }, [location, to, navigate]);
  return null;
}
