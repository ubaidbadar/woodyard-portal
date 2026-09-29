import { useState, useEffect, useCallback } from "react";
import getAxiosMessage from "../utils/getAxiosMessage";
import { AxiosRequestConfig } from "axios";
import { toast } from "../components/shared/toast";
import api from "../config/api";

type UseGetOptions = AxiosRequestConfig & {
    skip?: boolean;
};

type GetState<T> = {
    loading: boolean;
    data?: T;
    error?: string;
};

export default function useGet<T = unknown>(url: string, { skip, ...config }: UseGetOptions = {}) {
    const [state, setState] = useState<GetState<T>>({ loading: !skip });
    const configKey = JSON.stringify(config);

    const refetch = useCallback(async () => {
        setState(s => ({ ...s, loading: true }));

        try {
            const res = await api({ method: "GET", url, ...config });
            setState({ loading: false, data: res.data });
        } catch (err) {
            const error = getAxiosMessage(err);
            toast.error(error);
            setState({ loading: false, error });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url, configKey]);

    useEffect(() => {
        if (!skip) refetch();
    }, [refetch, skip]);

    const updateData = useCallback((updater: (currentData: T | undefined) => T | undefined) => {
        setState(currentState => ({
            ...currentState,
            data: updater(currentState.data),
        }));
    }, []);

    return { ...state, refetch, updateData };
}
