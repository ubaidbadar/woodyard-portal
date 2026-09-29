import { use } from 'react';
import { AuthContext } from './AuthContext';
import type { AuthContextType } from './types';

export function useAuth(): AuthContextType {
  return use(AuthContext);
}
