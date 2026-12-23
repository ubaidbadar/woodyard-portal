import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Camera, ChevronRight, FileText, LogOut, UserRound, type LucideIcon } from 'lucide-react';
import { logout } from '../../auth';
import { plural } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import { ConfirmModal } from '../../ui';
import LanguageTabs from '../shared/language_tabs';
import Page from '../shared/page';
import { Panel } from '../shared/parts';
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
      <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{business.name}</span><span className="sub">{t(me.role)} · {warehouses.length} {t(plural(warehouses.length, 'warehouse'))}</span></span>
      <ChevronRight aria-hidden="true" className="flip text-muted" />
    </Link></Rows>
    <Rows>{rows('/warehouses', '/workshops', '/people', '/balances', '/reports')}</Rows>
    <Rows>{rows('/day-book', '/reminders')}<Row to="/slips" icon={Camera} label={t('Slips and photos')} /><Row to="/settings/history" icon={FileText} label={t('Change history')} /></Rows>
    <Rows>
      {rows('/settings')}<Row to="/settings/account" icon={UserRound} label={t('Account')} />
      <div className="row min-h-15"><span className="flex-1 font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
      <div className="row min-h-13"><SyncState /></div>
    </Rows>
    {switchBusiness && <button type="button" className="btn btn-outline btn-large" onClick={switchBusiness}>{t('Switch business')}</button>}
    <ConfirmModal title={t('Log out?')} description={t('You will need to log in again to open your businesses.')} confirmText={t('Log out')} cancelText={t('Cancel')} onConfirm={() => void logout()} component={({ open }) => <button type="button" className="btn btn-outline btn-large" onClick={open}><LogOut aria-hidden="true" />{t('Log out')}</button>} />
  </Page>;
}
