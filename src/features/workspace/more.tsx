import { Link } from 'react-router';
import { ArrowDownToLine, Camera, ChevronRight, Factory, FileText, Settings2, Users, Warehouse, type LucideIcon } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import LogOutButton from '../shared/log_out_button';
import Page from '../shared/page';
import { Panel, RowText } from '../shared/parts';
import BusinessMark from './business_mark';
import { usePane } from './panes';
import { useWorkspace } from './workspace';

/** A line that opens another page, with its icon and an arrow. `on` marks the one that is open beside the list. */
export function MenuRow({ to, icon: Icon, title, detail, replace }: { to: string; icon: LucideIcon; title: string; detail?: string; replace?: boolean }) {
  const { open } = usePane();
  return <Link to={to} replace={replace} className="row min-h-15" aria-current={open === to || undefined}>
    <span className="icon-tile tone-plain"><Icon aria-hidden="true" /></span>
    <RowText title={title} detail={detail && <bdi className="block truncate">{detail}</bdi>} />
    <ChevronRight aria-hidden="true" className="flip text-muted" />
  </Link>;
}

/** The last tab: the business, every other list, and logging out. */
export default function More() {
  const { t } = useLanguage();
  const { business, me, can, switchBusiness } = useWorkspace();
  const inside = <><BusinessMark /><RowText title={business.name} detail={switchBusiness ? t('Switch business') : [t(me.role), business.phone].filter(Boolean).join(' · ')} /></>;
  const arrow = <ChevronRight aria-hidden="true" className="flip text-muted" />;
  const reports = can('SeeProfit') || can('SeeMoneyTotals');
  return <Page title={t('More')}>
    <Panel className="py-1.5!">{switchBusiness ? <button type="button" className="row min-h-15" onClick={switchBusiness}>{inside}{arrow}</button>
      : me.role === 'Owner' ? <Link to="/settings/business" className="row min-h-15">{inside}{arrow}</Link> : <div className="row min-h-15">{inside}</div>}</Panel>
    <Panel className="py-1.5!">
      <MenuRow to="/people" icon={Users} title={t('People')} />
      <MenuRow to="/warehouses" icon={Warehouse} title={t('Warehouses')} />
      <MenuRow to="/workshops" icon={Factory} title={t('Workshops')} />
      <MenuRow to="/stock-ins" icon={ArrowDownToLine} title={t('Stock list')} />
      <MenuRow to="/day-book" icon={FileText} title={t('Day book')} />
      {/* Everyone else finds the photos in Reports. */}
      {!reports && <MenuRow to="/slips" icon={Camera} title={t('Slips and photos')} />}
      <MenuRow to="/settings" icon={Settings2} title={t('Settings')} />
    </Panel>
    <div className="flex justify-center pt-1"><LogOutButton /></div>
  </Page>;
}
