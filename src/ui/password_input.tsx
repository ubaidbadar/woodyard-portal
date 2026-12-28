import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Input, { type InputProps } from './input';

/** `shown`: seen from the start, where it is made for someone else. */
export default function PasswordInput({ shown = false, ...props }: InputProps & { shown?: boolean }) {
  const [showPassword, setShowPassword] = useState(shown);

  return (
    <Input
      {...props}
      type={showPassword ? 'text' : 'password'}
      rightElement={
        <button
          type="button"
          className="-m-3 rounded-small p-3 text-muted hover:text-ink transition-colors cursor-pointer"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          aria-pressed={showPassword}
        >
          {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      }
    />
  );
}
