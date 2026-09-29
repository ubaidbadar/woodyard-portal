import { createContext } from 'react';
import { AUTH_STATE, AuthContextType } from './types';

const setAuth = () => {};

export const AuthContext = createContext<AuthContextType>({
    setAuth,
    logout: setAuth,
    ...AUTH_STATE
});
