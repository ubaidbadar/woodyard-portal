import { useLocation, useNavigate } from 'react-router';

/** Goes to a page, or with `true` to the one before. The first page of a visit has nothing of ours behind it, so it goes Home. */
export default function useBack(back: string | true) {
  const navigate = useNavigate();
  const arrived = useLocation().key === 'default';
  return () => { if (back !== true) void navigate(back); else if (arrived) void navigate('/'); else void navigate(-1); };
}
