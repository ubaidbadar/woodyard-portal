import { useEffect, useRef, useState } from 'react';
import type { AxiosRequestConfig } from 'axios';
import getAxiosMessage from '../utils/get_axios_message';
import { toast } from '../ui/toast';
import api from '../config/api';

export type UsePostOptions<TResponse = unknown> = AxiosRequestConfig & {
  onSuccess?: (data: TResponse) => void;
  onError?: (message: string) => void;
  /** Returns to the idle state this many ms after success. */
  resetDelay?: number;
  /** Suppresses the error toast. */
  silent?: boolean;
  /** When false, the request leaves `loading`/`data`/`error` untouched. */
  trackState?: boolean;
};

export type PostState<TResponse = unknown> = {
  loading: boolean;
  data?: TResponse;
  error?: string;
  body?: Record<string, unknown>;
};

export type Submit<TResponse = unknown> = (options?: UsePostOptions<TResponse>) => Promise<void>;

export type UsePostReturn<TResponse = unknown> = PostState<TResponse> & {
  submit: Submit<TResponse>;
  reset: () => void;
};

const IDLE = { loading: false } as const;

export default function usePost<TResponse = unknown>(url?: string): UsePostReturn<TResponse> {
  const [state, setState] = useState<PostState<TResponse>>(IDLE);
  // Refs (not state) so a double click in the same tick is still rejected.
  const inFlightRef = useRef(false);
  const resetTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimerRef.current), []);

  const reset = () => {
    window.clearTimeout(resetTimerRef.current);
    setState(IDLE);
  };

  const submit: Submit<TResponse> = async ({
    onSuccess,
    onError,
    resetDelay = 0,
    silent = false,
    trackState = true,
    ...config
  } = {}) => {
    if (trackState && inFlightRef.current) return;

    window.clearTimeout(resetTimerRef.current);
    const body = config.data as Record<string, unknown> | undefined;

    if (trackState) {
      inFlightRef.current = true;
      setState({ loading: true, body });
    }

    const request = { method: 'POST', url: config.url || url, ...config };
    try {
      const res = await api<TResponse>(request);
      if (onSuccess) onSuccess(res.data);

      if (trackState) {
        setState({ loading: false, data: res.data, body });
        if (resetDelay > 0) {
          resetTimerRef.current = window.setTimeout(() => setState(IDLE), resetDelay);
        }
        inFlightRef.current = false;
      }
    } catch (err) {
      // Not in a `finally`, and no `?.` or `||` in the `try`: the React Compiler skips a hook that has them.
      if (trackState) inFlightRef.current = false;
      const error = getAxiosMessage(err);
      if (!silent) toast.error(error);
      if (onError) onError(error);
      if (trackState) setState({ loading: false, body, error });
    }
  };

  return { ...state, submit, reset };
}
