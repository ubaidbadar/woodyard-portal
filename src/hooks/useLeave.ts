import { useNavigate } from 'react-router';
import { previousPath } from '../utils/trail';

/**
 * For a page that is finished with, such as a saved form: goes back to `to` if that is where we came from, otherwise `to`
 * takes its place. Either way Back never returns to the finished page. `also` is another address that counts as `to`.
 */
export default function useLeave() {
  const navigate = useNavigate();
  return (to: string, also?: string) => {
    const before = previousPath();
    if (before !== null && (before === to || before === also)) void navigate(-1);
    else void navigate(to, { replace: true });
  };
}
