import { useNavigate } from 'react-router';
import { jump, position, previousPath } from '../utils/trail';

/** After a form saved a record as a new one: the page of the new one takes the place of the form, and of the old one's page if we came from there. */
export default function useReplaced() {
  const navigate = useNavigate();
  return (old: string, next: string) => {
    if (previousPath() !== old) return void navigate(next, { replace: true });
    jump.goal = position() - 1;
    jump.then = next;
    void navigate(-1);
  };
}
