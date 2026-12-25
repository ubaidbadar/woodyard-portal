import { Link } from 'react-router';
import { pendingStore } from '../../data/sync';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import { useStore } from '../../utils/store';
import useWaitingEntries from './waiting_entries';

/** "All saved", "Sending 2", or "Offline": what the server still has to receive. `quiet` is only a green dot while all is well. */
export default function SyncState({ quiet = false }: { quiet?: boolean }) {
  const { t } = useLanguage();
  const connected = useOnline();
  const sending = useStore(pendingStore);
  const waiting = Math.max(sending, useWaitingEntries().length);
  const busy = waiting > 0 || !connected;
  const text = !connected ? `${t('Offline')}${waiting ? ` · ${waiting} ${t('waiting')}` : ''}` : waiting ? `${t('Sending')} ${waiting}` : t('All saved');
  const look = `inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold ${connected ? 'good' : 'text-warning-800'}`;
  const inside = <><span aria-hidden="true" className="size-2 rounded-full bg-current" /><span className={quiet && !busy ? 'sr-only' : ''}>{text}</span></>;
  return <span role="status">{busy ? <Link to="/waiting" className={`${look} hover:underline`}>{inside}</Link> : <span className={look}>{inside}</span>}</span>;
}
