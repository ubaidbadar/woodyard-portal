import { useState } from "react";
import getAxiosMessage from "../utils/getAxiosMessage";
import { AxiosRequestConfig, AxiosResponse } from "axios";
import { toast } from "../components/shared/toast";
import api from "../config/api";

type UsePostOptions = AxiosRequestConfig & {
    onSuccess?: (res: AxiosResponse) => void;
    onError?: (message: string) => void;
    resetDelay?: number;
    silent?: boolean;
    trackState?: boolean;
};

type PostState = {
    loading: boolean;
    data?: AxiosResponse;
    error?: string;
    body?: { [key: string]: any }
};

export type Submit = (options?: UsePostOptions) => Promise<void>

export type UsePostReturn = PostState & {
    submit: Submit;
};

export default function usePost(url?: string) {
    const [state, setState] = useState<PostState>({ loading: false });

    const submit = async ({ onSuccess, onError, resetDelay = 0, silent, trackState = true, ...config }: UsePostOptions) => {
        if (trackState && state.loading) return;
        const newState = { loading: true, body: config.data }
        if (trackState) setState(newState);
        try {
            const res = await api({
                method: "POST",
                url: config.url || url,
                ...config,
            });
            onSuccess?.(res.data);
            if (trackState) setState({ ...newState, loading: false, data: res.data });

            if (trackState && resetDelay) {
                setTimeout(() => setState({ loading: false, data: undefined }), resetDelay);
            }
        } catch (err) {
            const error = getAxiosMessage(err);
            if (!silent) toast.error(error);
            onError?.(error);
            if (trackState) setState({ ...newState, loading: false, error });
        }
    };

    return { ...state, submit } as UsePostReturn;
}
