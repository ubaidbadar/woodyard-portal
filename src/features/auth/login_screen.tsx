import { z } from 'zod';
import { useState } from 'react';
import AuthFrame from "../shared/auth_frame";
import { Form, Input, PasswordInput } from '../../ui';
import { login, loginGoogle, resetPassword } from '../../auth';
import { firebaseMessage } from '../../auth/firebase_error';

const schema = z.object({ identifier: z.string().trim().min(1, 'Enter your phone or email.'), password: z.string().min(1, 'Enter your password.') });

export default function LoginScreen() {
  const [googlePending, setGooglePending] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [reset, setReset] = useState(false);

  return (
    <AuthFrame>
        <div className="view" key={reset ? 'reset' : 'login'} data-direction={reset ? 'forward' : 'back'}>
          <div>
            <h1 className="h1">{reset ? 'Reset your password' : 'Log in'}</h1>
            <p className="mt-2 text-muted">{reset ? 'Enter the email connected to your account.' : 'Use your WoodYard mobile account.'}</p>
          </div>
          {reset ? (
            <Form className="space-y-4" schema={z.object({ email: z.email('Enter a valid email.') })}
              onSubmit={async ({ data, onSuccess, onError }) => {
                try { await resetPassword(String(data.email)); onSuccess('If an account exists, check your email for a reset link.'); }
                catch (error) { onError(firebaseMessage(error)); }
              }}
              component={({ register, errors, error, message, loading }) => <>
                <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message as string} />
                {error && <p role="alert" className="text-danger-600 text-sm">{error}</p>}
                {message && <p role="status" className="text-sm text-body">{message}</p>}
                <button className="btn btn-primary w-full" disabled={loading} aria-busy={loading}>Send reset link</button>
                <button type="button" className="btn btn-ghost w-full" onClick={() => setReset(false)}>Back to login</button>
              </>} />
          ) : (
            <>
              <Form className="space-y-4" schema={schema}
                onSubmit={async ({ data, onError, onSuccess }) => {
                  if (googlePending) return;
                  setGoogleError('');
                  try { await login(String(data.identifier), String(data.password)); onSuccess('Signed in'); }
                  catch (error) { onError(firebaseMessage(error)); }
                }}
                component={({ register, errors, loading, error }) => <>
                  <Input label="Phone or email" autoComplete="username" placeholder="0300 1234567" {...register('identifier')} error={errors.identifier?.message as string} />
                  <PasswordInput label="Password" autoComplete="current-password" {...register('password')} error={errors.password?.message as string} />
                  <button type="button" className="btn btn-text" disabled={loading || googlePending} onClick={() => { setGoogleError(''); setReset(true); }}>Forgot password?</button>
                  {error && <p role="alert" className="text-danger-600 text-sm">{error}</p>}
                  <button type="submit" className="btn btn-primary w-full" aria-busy={loading} disabled={loading || googlePending}>Log in</button>
              <div className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</div>
              <button type="button" className="btn btn-outline w-full" disabled={loading || googlePending} aria-busy={googlePending} onClick={async () => {
                setGooglePending(true); setGoogleError('');
                try { await loginGoogle(); }
                catch (error) { setGoogleError(firebaseMessage(error)); }
                finally { setGooglePending(false); }
              }}>Continue with Google</button>
              {googleError && <p role="alert" className="text-danger-600 text-sm">{googleError}</p>}
                </>} />
            </>
          )}
        </div>
    </AuthFrame>
  );
}
