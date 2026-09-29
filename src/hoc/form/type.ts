import { AxiosError } from 'axios';
import { UseFormRegister, FieldValues, FieldErrors, UseFormSetValue, UseFormWatch, Control } from 'react-hook-form';


export interface SubmitProps {
    data: FieldValues;
    onSuccess: (message: string) => void;
    onError: (err: AxiosError | string) => void;
    onReset: () => void;
    setError: (name: string, error: string) => void;
    onProgress: (message: string) => void;
}


export interface FormComponentProps {
    register: UseFormRegister<FieldValues>,
    errors: FieldErrors<FieldValues>
    error?: string
    message?: string
    loading?: boolean
    setValue: UseFormSetValue<FieldValues>
    watch: UseFormWatch<FieldValues>
    validation_errors?: ValidationError[]
    control: Control<FieldValues, any, FieldValues>
    onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>
    isEdit?: boolean
}

// @ts-ignore
export interface PropsType extends Omit<React.DetailedHTMLProps<React.FormHTMLAttributes<HTMLFormElement>, HTMLFormElement>, 'onSubmit'> {
    component: (props: FormComponentProps) => React.ReactNode,
    onSubmit?: (data: SubmitProps) => void | Promise<void>,
    defualtValues?: FieldValues,
    schema?: any,
}

export interface StateType {
    loading?: boolean,
    message?: string,
    error?: string,
    validation_errors?: ValidationError[]
}


interface ValidationError {
    location: string
    msg: string
    type: string
    path: string
    value: string
}
