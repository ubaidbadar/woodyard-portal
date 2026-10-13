---
name: base-data-forms-auth
description: How API calls, data fetching, mutations, forms, validation, login/session state and toast notifications work in this codebase (axios client, useGet, usePost, the Form component, the auth session store, toast). Use whenever the user wants to call an API, load or submit data, build a form, validate input, handle login/logout/tokens, show success or error messages, or add a page that talks to the backend.
---

# Data, forms and auth

Everything below already exists. Use and extend it; don't add a second HTTP client, a second form layer or a
second auth store. (`useGet`, `usePost` and `Form` are ready but no screen uses them yet.)

## API client: `src/config/api.ts`
Axios instance with `baseURL = import.meta.env.VITE_API_URL` (default `http://localhost:5001/api/v1`, documented in `.env.example`).
- Request interceptor adds `Authorization: Bearer <token>` from the session store.
- Response interceptor calls `logout()` on **401**, so every screen is signed out consistently.
- Always import `api` from here; never call `axios` directly. Turn any error into a message with `getAxiosMessage(err)` (`utils/get_axios_message.ts`).

## Reading data: `useGet<T>(url, options?)`
```tsx
const { data, loading, error, refetch, updateData } = useGet<Post[]>('/posts', { params: { page } });
```
- Fetches on mount and when `url` changes; aborts the previous request; shows an error toast automatically.
- `loading` is **derived** (not stored); `skip: true` defers the first request until `refetch()`.
- `refetch()` returns nothing (not a promise). `updateData(prev => next)` edits the cached data locally (optimistic edits).
- Options other than `skip` are passed to axios (`params`, headers…). A change to `params` refetches (they are part of the request key); other options are read when the request starts, so changing them alone does not refetch.

## Writing data: `usePost<TResponse>(url?)`
```tsx
const { submit, loading, error, data, reset } = usePost<Login>('/auth/login');
await submit({ data: { email, password }, onSuccess: (res) => setAuth(res.user, res.token) });
```
- One request in flight at a time (double clicks ignored). Error toast by default; `silent: true` to suppress.
- `onSuccess(data)` / `onError(message)`, `resetDelay` (return to idle after ms), `trackState: false` for fire-and-forget calls.
- Other methods: pass `{ method: 'PUT', url }`; it is a thin axios wrapper, not a router.

## Forms: `ui/form` (react-hook-form + zod)
```tsx
<Form
  schema={z.object({ email: z.email(), password: z.string().min(8) })}
  defaultValues={{ email: '' }}
  onSubmit={async ({ data, onSuccess, onError, setError }) => {
    try { await api.post('/auth/login', data); onSuccess('Welcome back'); }
    catch (err) { onError(err); }                    // or setError('email', 'Already taken') for a field error
  }}
  component={({ register, errors, loading, error }) => (
    <>
      <Input label="Email" {...register('email')} error={errors.email?.message as string} />
      <button type="submit" className="btn btn-primary" disabled={loading} aria-busy={loading}>Sign in</button>
      {error && <p role="alert">{error}</p>}
    </>
  )}
/>
```
`onSubmit` receives `{ data, onProgress, onSuccess, onError, onReset, setError }`. `component` receives `register, errors, setValue, watch, control, loading, message, error, onSubmit`. A named submit button
(`<button name="intent" value="draft">`) writes its value into the form data; with a `schema`, declare that field in it (`intent: z.string().optional()`) or zod strips it.
`loading` stays on until `onSubmit` calls `onSuccess`, `onError`, `onReset` or `setError` (or throws), so every path must end in one of them.
For a **small, new** form with no client-side schema, a React 19 `<form action>` + `useActionState` is also fine (see `base-react-rules`). Show pending on its submit with `useFormStatus` in a small submit component (`disabled={pending} aria-busy={pending}`). Pick one per form; don't mix.

## Auth session: `src/auth`
- `sessionStore` (`auth/session.ts`) is the single source of truth, persisted to `localStorage` and kept in sync across tabs (`storage` event). Both React and the axios interceptors read it, so there is **no** Context/Provider.
- In components: `const { user, token, isAuthenticated, setAuth, logout } = useAuth()`. Outside React (interceptors, utils): import `getToken`, `setAuth`, `logout` from `auth`.
- `setAuth(partialUser, token?)` merges the user and keeps the old token if none is given.
- `AuthListener` (mounted in `main.tsx`) handles the `?linked=` / `?link_error=` params after social-account linking and refreshes `/auth/me`. Delete it in projects without that flow.
- `auth/types.ts` (`User`, `SocialAccount`, `brandTones`…) is the domain model of the original app: replace it per project.
- Route protection isn't built in yet (`react-router` v7 is installed and `BrowserRouter` wraps the app; import from `react-router`, not the `react-router-dom` shim). When adding it, make a small `RequireAuth` that reads `useAuth().isAuthenticated`.

## Notifications: `toast`
`toast.success|error|warning|info(message)` from `ui`. Callable from anywhere (hooks, interceptors); `<ToastContainer />` is mounted once in `main.tsx`. Hooks already toast their own errors, so don't toast the same error again in a component.
