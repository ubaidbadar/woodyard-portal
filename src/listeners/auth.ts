import { useEffect, startTransition } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/auth';
import api from '../config/api';
import { toast } from '../components/shared/toast';

export default function AuthListener() {
  const { isAuthenticated, setAuth } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const linked = searchParams.get('linked');
  const linkError = searchParams.get('link_error');

  useEffect(() => {
    if (!isAuthenticated) return;

    if (linkError) {
      toast.error(linkError);
      startTransition(() => {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete('link_error');
            next.delete('platform');
            return next;
          },
          { replace: true },
        );
      });
    }

    if (linked) {
      const abortController = new AbortController();

      api
        .get('/auth/me', { signal: abortController.signal })
        .then((res) => {
          const providers = res.data?.data?.user?.providers;
          if (providers) {
            setAuth({ providers });
          }

          startTransition(() => {
            setSearchParams(
              (prev) => {
                const next = new URLSearchParams(prev);
                next.delete('linked');
                return next;
              },
              { replace: true },
            );
          });
        })
        .catch((err) => {
          if (!abortController.signal.aborted) {
            // Only handle non-aborted errors
            console.error('Failed to sync auth after account linking:', err);
          }
        });

      return () => {
        abortController.abort();
      };
    }
  }, [isAuthenticated, linked, linkError, setAuth, setSearchParams]);

  return null;
}