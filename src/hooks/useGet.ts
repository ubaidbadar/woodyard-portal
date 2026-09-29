import { useState, useEffect, useCallback, useRef } from 'react';
import axios, { type AxiosRequestConfig } from 'axios';
import getAxiosMessage from '../utils/getAxiosMessage';
import { toast } from '../components/shared/toast';
import api from '../config/api';

export type UseGetOptions = AxiosRequestConfig & {
  skip?: boolean;
};

export type GetState<T> = {
  loading: boolean;
  data?: T;
  error?: string;
};

export default function useGet<T = unknown>(url: string, { skip, ...config }: UseGetOptions = {}) {
  const [state, setState] = useState<GetState<T>>(() => ({
    loading: !skip,
    data: undefined,
    error: undefined,
  }));

  const abortControllerRef = useRef<AbortController | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      setState((prev) => ({ ...prev, loading: true, error: undefined }));

      try {
        const res = await api({
          method: 'GET',
          url,
          signal,
          ...configRef.current,
        });

        if (!signal?.aborted) {
          setState({ loading: false, data: res.data, error: undefined });
        }
      } catch (err) {
        if (axios.isCancel(err) || signal?.aborted) {
          return;
        }

        const error = getAxiosMessage(err);
        toast.error(error);
        setState((prev) => ({ ...prev, loading: false, error }));
      }
    },
    [url],
  );

  const refetch = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    await fetchData(controller.signal);
  }, [fetchData]);

  useEffect(() => {
    if (skip) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    fetchData(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchData, skip]);

  const updateData = useCallback((updater: (currentData: T | undefined) => T | undefined) => {
    setState((current) => ({
      ...current,
      data: updater(current.data),
    }));
  }, []);

  return { ...state, refetch, updateData };
}

