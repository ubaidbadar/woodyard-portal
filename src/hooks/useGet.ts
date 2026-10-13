import { useEffect, useEffectEvent, useState } from 'react';
import type { AxiosRequestConfig } from 'axios';
import getAxiosMessage from '../utils/get_axios_message';
import { toast } from '../ui/toast';
import api from '../config/api';

export type UseGetOptions = AxiosRequestConfig & {
  /** Skips the automatic request; an explicit `refetch()` still runs it. */
  skip?: boolean;
};

interface Result<T> {
  /** Which request produced this result, so loading can be derived instead of stored. */
  key?: string;
  data?: T;
  error?: string;
}

export default function useGet<T = unknown>(url: string, { skip = false, ...config }: UseGetOptions = {}) {
  const [requestCount, setRequestCount] = useState(0);
  const [result, setResult] = useState<Result<T>>({});
  const readConfig = useEffectEvent(() => config);

  const enabled = !skip || requestCount > 0;
  // `params` are part of what is being requested, so changing them refetches (e.g. pagination).
  const requestKey = `${requestCount}:${url}:${JSON.stringify(config.params ?? null)}`;
  const loading = enabled && result.key !== requestKey;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    api<T>({ method: 'GET', url, signal: controller.signal, ...readConfig() })
      .then((res) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, data: res.data });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const error = getAxiosMessage(err);
        toast.error(error);
        setResult((prev) => ({ key: requestKey, data: prev.data, error }));
      });

    return () => controller.abort();
  }, [enabled, url, requestKey]);

  const refetch = () => setRequestCount((count) => count + 1);

  const updateData = (updater: (currentData: T | undefined) => T | undefined) => {
    setResult((prev) => ({ ...prev, data: updater(prev.data) }));
  };

  return {
    loading,
    data: result.data,
    error: loading ? undefined : result.error,
    refetch,
    updateData,
  };
}
