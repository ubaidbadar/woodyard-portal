import { useState, useCallback, useRef, useEffect } from 'react';
import { type AxiosRequestConfig, type AxiosResponse } from 'axios';
import getAxiosMessage from '../utils/getAxiosMessage';
import { toast } from '../components/shared/toast';
import api from '../config/api';

export type UsePostOptions = AxiosRequestConfig & {
  onSuccess?: (res: AxiosResponse) => void;
  onError?: (message: string) => void;
  resetDelay?: number;
  silent?: boolean;
  trackState?: boolean;
};

export type PostState = {
  loading: boolean;
  isPending: boolean;
  data?: AxiosResponse;
  error?: string;
  body?: Record<string, unknown>;
};

export type Submit = (options?: UsePostOptions) => Promise<void>;

export type UsePostReturn = PostState & {
  submit: Submit;
  reset: () => void;
};

export default function usePost(url?: string): UsePostReturn {
  const [state, setState] = useState<PostState>({
    loading: false,
    isPending: false,
  });

  const resetTimeoutRef = useRef<number | undefined>(undefined);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (resetTimeoutRef.current !== undefined) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  const reset = useCallback(() => {
    if (resetTimeoutRef.current !== undefined) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = undefined;
    }
    setState({ loading: false, isPending: false });
  }, []);

  const submit: Submit = useCallback(
    async (options: UsePostOptions = {}) => {
      const {
        onSuccess,
        onError,
        resetDelay = 0,
        silent = false,
        trackState = true,
        ...config
      } = options;

      if (trackState && state.loading) return;

      if (resetTimeoutRef.current !== undefined) {
        clearTimeout(resetTimeoutRef.current);
        resetTimeoutRef.current = undefined;
      }

      const requestBody = config.data as Record<string, unknown> | undefined;

      if (trackState) {
        setState({
          loading: true,
          isPending: true,
          body: requestBody,
          error: undefined,
        });
      }

      try {
        const res = await api({
          method: 'POST',
          url: config.url || url,
          ...config,
        });

        if (isMountedRef.current) {
          onSuccess?.(res.data);
          if (trackState) {
            setState({
              loading: false,
              isPending: false,
              data: res.data,
              body: requestBody,
              error: undefined,
            });

            if (resetDelay > 0) {
              resetTimeoutRef.current = window.setTimeout(() => {
                if (isMountedRef.current) {
                  setState({ loading: false, isPending: false });
                }
              }, resetDelay);
            }
          }
        }
      } catch (err) {
        const error = getAxiosMessage(err);
        if (!silent) {
          toast.error(error);
        }
        onError?.(error);

        if (isMountedRef.current && trackState) {
          setState({
            loading: false,
            isPending: false,
            body: requestBody,
            error,
          });
        }
      }
    },
    [state.loading, url],
  );

  return { ...state, submit, reset };
}

