import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Camera, ChevronRight, Coins, FileText, HardDriveDownload, Languages, MapPin, Receipt, Scale, ShieldCheck, UserRound, Users, type LucideIcon } from 'lucide-react';
import { num } from '../../data/format';
import { typePlural } from '../../data/model';
import { toExpenseType, toUnit } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import LanguageTabs from '../shared/language_tabs';
import Page from '../shared/page';
import { Panel, RowText } from '../shared/parts';
import ThemeRow from '../shared/theme_row';
import BusinessMark from '../workspace/business_mark';
import { MenuRow } from '../workspace/more';
import { usePane } from '../workspace/panes';
import { useRecords, useWorkspace } from '../workspace/workspace';

/** Settings: the business, account, language, business setup and safety. */
export default function Settings() {
  const { t } = useLanguage();
  const { me, can, business } = useWorkspace();
  const { open } = usePane();
  const owner = can('ManageStaff');
  const units = useRecords('units', toUnit).data;
  const types = useRecords('expenseTypes', toExpenseType).data;
  // Going from one setting to another does not pile up pages to go back through.
  const replace = open.startsWith('/settings/');
  const item = (page: string, icon: LucideIcon, title: string, detail?: string) => <MenuRow to={`/settings/${page}`} icon={icon} title={t(title)} detail={detail} replace={replace} />;
  const group = (title: string, rows: ReactNode) => <section aria-label={title} className="space-y-2"><h2 className="section">{title}</h2><Panel className="py-1.5!">{rows}</Panel></section>;
  return <Page title={t('Settings')} back="/more">
    <Panel className="py-1.5!">
      {me.role === 'Owner' && <Link to="/settings/business" replace={replace} className="row min-h-15" aria-current={open === '/settings/business' || undefined}>
        <BusinessMark /><RowText title={business.name} detail={t('Name, phone, address and logo')} /><ChevronRight aria-hidden="true" className="flip text-muted" /></Link>}
      {item('account', UserRound, 'Account', `${me.name} · ${me.login}`)}
    </Panel>
    <Panel className="py-1.5!">
      <div className="row min-h-15"><span className="icon-tile tone-plain"><Languages aria-hidden="true" /></span><span className="flex-1 font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
      <ThemeRow />
    </Panel>
    {(owner || (can('SeeRates') && can('EditPeople'))) && group(t('Business setup'), <>
      {owner && <>
        {item('units', Scale, 'Units', units?.map((u) => (u.kg === 1 ? t(u.name) : `${t(u.name)} = ${num(u.kg)} ${t('kg')}`)).join(' · ') ?? '\u00a0')}
        {item('expense-types', Receipt, 'Expense types', types ? `${types.length} ${t('types')} · ${t('add your own')}` : '\u00a0')}
        {item('people-types', Users, 'People types', Object.values(typePlural).slice(0, 5).map(t).join(', '))}
        {item('cities', MapPin, 'Cities', t('The list workshops and people choose from'))}
      </>}
      {can('SeeRates') && can('EditPeople') && item('rates', Coins, 'Usual rates', t('What workshops charge and buyers pay'))}
    </>)}
    {group(t('Safety'), <>
      {owner && item('staff', ShieldCheck, 'Staff', t('Who can use this business and what they see'))}
      {can('Export') && item('backup', HardDriveDownload, 'Backup', t('Download everything as Excel'))}
      <Link to="/slips" className="row min-h-15"><span className="icon-tile tone-plain"><Camera aria-hidden="true" /></span><RowText title={t('Slips and photos')} detail={t('Every picture you added')} /><ChevronRight aria-hidden="true" className="flip text-muted" /></Link>
      {item('history', FileText, 'Change history', t('Every edit and cancel'))}
    </>)}
  </Page>;
}
