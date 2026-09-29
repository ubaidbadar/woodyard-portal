import { useState, useCallback, type BaseSyntheticEvent } from 'react';
import { type FieldValues, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type PropsType, type StateType } from './type';
import errHandler from '../../utils/getAxiosMessage';

export default function Form({
  component,
  onSubmit,
  defaultValues,
  defualtValues,
  schema,
  ...props
}: PropsType) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
    setValue,
    watch,
    control,
  } = useForm({
    defaultValues: defaultValues ?? defualtValues,
    resolver: schema ? zodResolver(schema) : undefined,
  });

  const [state, setState] = useState<StateType>({});

  const submit = useCallback(
    async (data: FieldValues, e?: BaseSyntheticEvent) => {
      e?.stopPropagation();
      if (state.loading) return;

      setState({ loading: true });

      if (onSubmit) {
        try {
          await onSubmit({
            data,
            onProgress: (message: string) => setState({ loading: true, message }),
            onSuccess: (message: string) => setState({ message, loading: false }),
            onError: (error) => {
              const errorMessage = typeof error === 'string' ? error : errHandler(error);
              setState({ error: errorMessage, loading: false });
            },
            onReset: () => {
              reset();
              setState({});
            },
            setError: (name, error) => {
              setState({ loading: false });
              setError(name, { message: error });
            },
          });
        } catch (err: unknown) {
          setState({ error: errHandler(err), loading: false });
        }
      }
    },
    [onSubmit, reset, setError, state.loading],
  );

  const onSub = useCallback(
    (event?: BaseSyntheticEvent) => {
      const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;

      if (
        (submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement) &&
        submitter.name
      ) {
        setValue(submitter.name, submitter.value, { shouldDirty: true });
      }

      return handleSubmit(submit)(event);
    },
    [handleSubmit, setValue, submit],
  );

  return (
    <form {...props} onSubmit={onSub}>
      {component({
        register,
        errors,
        ...state,
        setValue,
        watch,
        control,
        onSubmit: onSub,
      })}
    </form>
  );
}

