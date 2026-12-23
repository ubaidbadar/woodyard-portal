import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { knownBrowser } from '../../auth/session';
import CreateAccount from './create_account';
import ForgotPassword from './forgot_password';
import Login from './login';
import NewPassword from './new_password';
import Welcome from './welcome';

/** Everything someone who is not logged in can open. Any other address waits until after the login. */
export default function AuthPages() {
  const { pathname, search } = useLocation();
  useEffect(() => { document.title = 'WoodYard'; window.scrollTo(0, 0); }, [pathname]);
  const start = pathname === '/';
  return <Routes>
    <Route path="welcome" element={<Welcome />} />
    <Route path="login" element={<Login />} />
    <Route path="create-account" element={<CreateAccount />} />
    <Route path="forgot-password" element={<ForgotPassword />} />
    <Route path="new-password" element={<NewPassword />} />
    <Route path="*" element={<Navigate to={start && !knownBrowser() ? '/welcome' : '/login'} replace state={start ? null : { next: pathname + search }} />} />
  </Routes>;
}
