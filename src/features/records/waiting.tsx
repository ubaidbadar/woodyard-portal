import { CheckCircle2 } from 'lucide-react';
import { rs } from '../../data/format';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Empty, Notice, Panel } from '../shared/parts';
import useWaitingEntries from '../workspace/waiting_entries';
import { useWorkspace } from '../workspace/workspace';

/** Entries that are only in this browser until the internet is back. */
export default function Waiting() {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const online = useOnline();
  const entries = useWaitingEntries();
  return <Page title={t('Sending entries')} subtitle={`${entries.length} ${t('waiting')}`} back="/" plain>
    {!entries.length ? <Panel><Empty icon={CheckCircle2} title={t(online ? 'Everything is sent' : 'Nothing is waiting')} text={t(online ? 'All entries are saved online.' : 'What you add now is kept here and sent when the internet is back.')} /></Panel> : <>
      <Notice tone="wait" title={`${entries.length} ${t('entries are not sent yet.')}`}>{t('They are safe here. Nothing is lost. They will be sent when the internet is back.')}</Notice>
      <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.4fr_1fr]">
        <Panel title={t('Waiting entries')}>{entries.map((e) => <div key={e.id} className="row">
          <span className="min-w-0 flex-1"><span className="block font-semibold text-ink"><bdi>{e.title}</bdi></span><span className="sub"><bdi>{[e.amount !== 0 && can('SeeMoneyTotals') && rs(e.amount), e.time].filter(Boolean).join(' · ')}</bdi></span></span>
          <span className="tag-wait">{t(online ? 'Sending' : 'No internet')}</span>
        </div>)}</Panel>
        <Panel title={t('What you can do')}><ol className="list-decimal space-y-1.5 ps-5 text-sm">
          <li>{t('Turn on Wi-Fi or mobile data.')}</li><li>{t('Keep this page open for a minute.')}</li><li>{t('Do not log out before they are sent.')}</li>
        </ol></Panel>
      </div>
    </>}
  </Page>;
}
