import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { ChevronRight, Coins, FileText, HardDriveDownload, MapPin, Moon, Receipt, Scale, ShieldCheck, UserRound, Users, Warehouse, type LucideIcon } from 'lucide-react';
import { num, plural } from '../../data/format';
import { typePlural } from '../../data/model';
import { toExpenseType, toStaff, toUnit } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { useCities } from '../shared/city_field';
import Page from '../shared/page';
import { BusinessMark } from '../workspace/shell';
import { useRecords, useWorkspace } from '../workspace/workspace';

function Item({ to, icon: Icon, title, detail, open }: { to: string; icon?: LucideIcon; title: string; detail?: string; open: boolean }) {
  const { pathname } = useLocation();
  return <Link to={to} replace={pathname.startsWith('/settings/')} className="row min-h-16" aria-current={open ? 'page' : undefined}>
    {Icon ? <span className="icon-tile"><Icon aria-hidden="true" /></span> : <BusinessMark className="size-10 text-sm" />}
    <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{title}</span><span className="sub truncate"><bdi>{detail ?? '\u00a0'}</bdi></span></span>
    <ChevronRight aria-hidden="true" className="flip text-muted" />
  </Link>;
}

/** The list of settings, which stays beside the open one on a computer. */
function SettingsMenu() {
  const { t } = useLanguage();
  const { me, can, business, warehouses } = useWorkspace();
  const { pathname } = useLocation();
  const owner = can('ManageStaff');
  const units = useRecords('units', toUnit).data;
  const types = useRecords('expenseTypes', toExpenseType).data;
  const staff = useRecords('staff', toStaff).data?.filter((m) => m.role !== 'Owner');
  const cities = useCities().filter((c) => !c.hidden);
  const item = (page: string, icon: LucideIcon | undefined, title: string, detail: string | undefined, first = false) => {
    const to = page.startsWith('/') ? page : `/settings/${page}`;
    return <Item to={to} icon={icon} title={title} detail={detail} open={pathname.startsWith(to) || (first && pathname === '/settings')} />;
  };
  const group = (title: string, children: ReactNode) => <section aria-label={title || undefined}>
    {title && <h2 className="mb-2 px-1 text-[0.8125rem] font-semibold text-muted">{title}</h2>}
    <div className="rounded-card bg-surface px-4 py-1 shadow-card">{children}</div>
  </section>;
  return <nav aria-label={t('Settings')} className="space-y-3.5">
    {me.role === 'Owner' && group('', item('business', undefined, business.name, `${t(me.role)} · ${warehouses.length} ${t(plural(warehouses.length, 'warehouse'))}`, true))}
    {group('', <>{item('account', UserRound, t('Account'), `${me.name} · ${me.login}`, me.role !== 'Owner')}{item('appearance', Moon, t('Language and look'), `${t('English')}, ${t('Urdu')}, ${t('dark mode')}`)}</>)}
    {(owner || (can('SeeRates') && can('EditPeople'))) && group(t('Business setup'), <>
      {owner && <>
        {item('units', Scale, t('Units'), units?.map((u) => (u.kg === 1 ? t(u.name) : `${t(u.name)} = ${num(u.kg)} kg`)).join(' · '))}
        {item('expense-types', Receipt, t('Expense types'), types && `${types.length} ${t('types')} · ${t('add your own')}`)}
        {item('people-types', Users, t('People types'), Object.values(typePlural).slice(1, 5).map(t).join(', '))}
        {item('/warehouses', Warehouse, t('Warehouses'), warehouses.map((w) => w.city || w.name).join(', '))}
        {item('cities', MapPin, t('Cities'), `${cities.length} ${t('cities')} · ${t('people and workshops pick from this list')}`)}
      </>}
      {can('SeeRates') && can('EditPeople') && item('rates', Coins, t('Usual rates'), t('What workshops charge and buyers pay'))}
    </>)}
    {group(t('Safety'), <>
      {owner && item('staff', ShieldCheck, t('Staff'), !staff ? undefined : staff.length ? `${staff.map((m) => m.name).join(', ')} · ${t('who sees what')}` : t('Add an assistant for a warehouse'))}
      {can('Export') && item('backup', HardDriveDownload, t('Backup'), t('Download everything as Excel'))}
      {item('history', FileText, t('Change history'), t('Every edit and cancel'))}
    </>)}
  </nav>;
}

interface SettingsFrameProps {
  title: string;
  subtitle?: string;
  /** The list itself is the page on a phone or tablet. */
  list?: boolean;
  back?: string;
  action?: ReactNode;
  children: ReactNode;
}

/** Computer: the list and the open setting side by side. Smaller screens: one after the other. */
export default function SettingsFrame({ title, subtitle, list, back = '/settings', action, children }: SettingsFrameProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const all = t(can('ManageStaff') ? 'Owner settings' : 'Your settings');
  return <Page title={t('Settings')} subtitle={all} phoneTitle={list ? undefined : title} phoneSubtitle={subtitle} back={list ? undefined : back} phoneBack narrow plain>
    <div className="grid items-start gap-5 *:min-w-0 desk:grid-cols-[22.5rem_minmax(0,1fr)]">
      <div className={list ? '' : 'max-desk:hidden'}><SettingsMenu /></div>
      <section aria-label={title} className={`space-y-4 ${list ? 'max-desk:hidden' : ''}`}>
        <div className={`flex flex-wrap items-end justify-between gap-3 ${action ? '' : 'max-desk:hidden'}`}>
          <div className="max-desk:hidden"><p className="text-[0.8125rem] text-muted">{t('Settings')} / {title}</p><h2 className="h4">{title}</h2>{subtitle && <p className="text-sm text-muted">{subtitle}</p>}</div>
          {action}
        </div>
        {children}
      </section>
    </div>
  </Page>;
}
