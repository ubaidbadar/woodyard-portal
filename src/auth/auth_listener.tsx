import { useEffect, useEffectEvent, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../config/api';
import { toast } from '../ui/toast';
import { setAuth } from './session';
import { useAuth } from './useAuth';

/** Handles the query params the API appends when redirecting back from social account linking. */
export default function AuthListener() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const linked = searchParams.get('linked');
  const linkError = searchParams.get('link_error');
  // Toasting is not idempotent, so remember the error already shown (StrictMode re-runs effects).
  const shownErrorRef = useRef<string | null>(null);

  const removeParams = useEffectEvent((...keys: string[]) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        keys.forEach((key) => next.delete(key));
        return next;
      },
      { replace: true },
    );
  });

  useEffect(() => {
    if (!isAuthenticated || !linkError || shownErrorRef.current === linkError) return;
    shownErrorRef.current = linkError;
    toast.error(linkError);
    removeParams('link_error', 'platform');
  }, [isAuthenticated, linkError]);

  useEffect(() => {
    if (!isAuthenticated || !linked) return;
    const controller = new AbortController();

    api
      .get('/auth/me', { signal: controller.signal })
      .then((res) => {
        const providers = res.data?.data?.user?.providers;
        if (providers) setAuth({ providers });
        removeParams('linked');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          console.error('Failed to sync auth after account linking:', err);
        }
      });

    return () => controller.abort();
  }, [isAuthenticated, linked]);

  return null;
}
