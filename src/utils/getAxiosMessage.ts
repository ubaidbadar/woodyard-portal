import { AxiosError } from "axios";

export default function getAxiosMessage(err: AxiosError | unknown) {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    const message = err?.response?.data?.message || err?.response?.data?.status || err?.response?.message || err.message || 'Something went wrong!';
    return message;
}