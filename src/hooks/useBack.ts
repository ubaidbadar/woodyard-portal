import { useNavigate } from 'react-router';
import { previousPath } from '../utils/trail';

/** Goes to the page before. With none of ours behind, the parent page takes this one's place. */
export default function useBack(back: string | true) {
  const navigate = useNavigate();
  return () => { if (previousPath() !== null) void navigate(-1); else void navigate(back === true ? '/' : back, { replace: true }); };
}
