import { useState } from 'react';
import { useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { logout } from '../../auth';
import { BottomSheet, toast } from '../../ui';

export default function LogoutAction() {
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  async function confirm() {
    setPending(true);
    try {
      await logout();
      void navigate('/', { replace: true });
    } catch {
      toast.error('Could not log out. Try again.');
    } finally {
      setPending(false);
    }
  }
  return <BottomSheet label="Log out?" component={({ open }) =>
    <button className="btn btn-ghost max-sm:px-3" aria-label="Log out" title="Log out" disabled={pending} onClick={open}>
      <LogOut aria-hidden="true" /><span className="hidden sm:inline">Log out</span>
    </button>}>
    {close => <div className="mx-auto max-w-md space-y-4">
      <h2 className="h3">Log out?</h2>
      <p>You will need to log in again to open your businesses.</p>
      <button className="btn btn-primary w-full" disabled={pending} aria-busy={pending} onClick={confirm}>Log out</button>
      <button className="btn btn-ghost w-full" disabled={pending} onClick={close}>Cancel</button>
    </div>}
  </BottomSheet>;
}
