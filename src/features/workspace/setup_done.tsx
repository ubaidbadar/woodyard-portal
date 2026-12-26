import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { previousPath } from '../../utils/trail';
import { useWorkspace } from './workspace';

/**
 * On a setup address once the setup is finished. Finishing it leads Home; coming back to a step with Back goes on past
 * it, so the finished steps are never seen again.
 */
export default function SetupDone({ settingUp }: { settingUp: boolean }) {
  const [finishedHere] = useState(settingUp);
  const location = useLocation();
  const navigate = useNavigate();
  const { business } = useWorkspace();
  useEffect(() => {
    if (settingUp) return;
    if (!finishedHere && previousPath() !== null) void navigate(-1);
    else void navigate('/', { replace: true, state: { justSetUp: business.id } });
  }, [settingUp, finishedHere, location, navigate, business.id]);
  return null;
}
