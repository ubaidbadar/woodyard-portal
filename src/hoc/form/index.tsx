'use client';
import React, { useState } from "react"
import { FieldValues, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PropsType, StateType } from "./type";
import errHandler from "../../utils/getAxiosMessage";

export default function Form({ component, onSubmit, defualtValues, schema, ...props }: PropsType) {
    const { register, handleSubmit, formState: { errors }, reset, setError, setValue, watch, control } = useForm({
        defaultValues: defualtValues,
        resolver: schema ? zodResolver(schema) : undefined,
    });
    const [state, setState] = useState<StateType>({})
    const submit = async (data: FieldValues, e?: React.BaseSyntheticEvent) => {
        e?.stopPropagation();
        if (state.loading) return
        setState({ loading: true });
        if (onSubmit) {
            try {
                await onSubmit({
                    data,
                    onProgress: (message: string) => setState({ loading: true, message }),
                    onSuccess: message => setState({ message }),
                    onError: error => {
                        setState(typeof error === 'string' ? { error } : errHandler(error));
                    },
                    onReset: () => {
                        reset();
                        setState({})
                    },
                    setError: (name, error) => {
                        setState({});
                        setError(name, { message: error })
                    }
                })
            }
            catch (err: any) {
                setState({ error: errHandler(err) })
            }
        }
    }
    const onSub = (event?: React.BaseSyntheticEvent) => {
        const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;

        if (
            (submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement)
            && submitter.name
        ) {
            setValue(submitter.name, submitter.value, { shouldDirty: true });
        }

        return handleSubmit(submit)(event);
    };
    return (
        <form
            {...props}
            onSubmit={onSub}
        >
            {component({ register, errors, ...state, setValue, watch, control, onSubmit: onSub })}
        </form>
    )
}
