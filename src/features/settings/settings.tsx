import { useWorkspace } from '../workspace/workspace';
import Account from './account';
import BusinessSettings from './business';

/** The list of settings; a computer also opens the first one beside it. */
export default function Settings() {
  const { me } = useWorkspace();
  return me.role === 'Owner' ? <BusinessSettings list /> : <Account list />;
}
