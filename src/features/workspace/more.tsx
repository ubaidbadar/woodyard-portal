import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Camera, ChevronRight, FileText, UserRound, type LucideIcon } from 'lucide-react';
import { plural } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import LanguageTabs from '../shared/language_tabs';
import LogOutButton from '../shared/log_out_button';
import Page from '../shared/page';
import { Panel, RowText } from '../shared/parts';
import ThemeRow from '../shared/theme_row';
import { allowed, destinations } from './navigation';
import { BusinessMark, SyncState } from './shell';
import { useWorkspace } from './workspace';

function Row({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return <Link to={to} className="row min-h-15"><span className="icon-tile"><Icon aria-hidden="true" /></span><span className="flex-1 font-semibold text-ink">{label}</span><ChevronRight aria-hidden="true" className="flip text-muted" /></Link>;
}
const Rows = ({ children }: { children: ReactNode }) => <Panel className="py-1.5">{children}</Panel>;

/** The third tab of a phone: every other page, in the groups they belong to. */
export default function More() {
  const { t } = useLanguage();
  const { business, warehouses, me, can, switchBusiness } = useWorkspace();
  const list = allowed(destinations, can);
  const rows = (...paths: string[]) => list.filter((item) => paths.includes(item.to)).map((item) => <Row key={item.to} to={item.to} icon={item.icon} label={t(item.label)} />);
  return <Page title={t('More')}>
    <Rows><Link to="/settings" className="row min-h-15">
      <BusinessMark className="size-10 rounded-full text-sm" />
      <RowText title={business.name} detail={<>{t(me.role)} · {warehouses.length} {t(plural(warehouses.length, 'warehouse'))}</>} />
      <ChevronRight aria-hidden="true" className="flip text-muted" />
    </Link></Rows>
    <Rows>
      <div className="row min-h-15"><span className="flex-1 font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
      <ThemeRow />
    </Rows>
    <Rows>{rows('/warehouses', '/workshops', '/people', '/balances', '/reports')}</Rows>
    <Rows>{rows('/day-book', '/reminders')}<Row to="/slips" icon={Camera} label={t('Slips and photos')} /><Row to="/settings/history" icon={FileText} label={t('Change history')} /></Rows>
    <Rows>
      {rows('/settings')}<Row to="/settings/account" icon={UserRound} label={t('Account')} />
      <div className="row min-h-13"><SyncState /></div>
    </Rows>
    {switchBusiness && <button type="button" className="btn btn-outline btn-large" onClick={switchBusiness}>{t('Switch business')}</button>}
    <div className="flex justify-center pt-4"><LogOutButton /></div>
  </Page>;
}
