import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Coins, FileText, HardDriveDownload, MapPin, Receipt, Scale, ShieldCheck, Users, Warehouse, type LucideIcon } from 'lucide-react';
import { logout } from '../../auth';
import { initials, num } from '../../data/format';
import { typePlural, UserError } from '../../data/model';
import { toExpenseType, toStaff, toUnit } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, ConfirmModal, Modal, toast } from '../../ui';
import { useCities } from '../shared/city_field';
import { FaceField, TextField } from '../shared/fields';
import LanguageTabs from '../shared/language_tabs';
import Page from '../shared/page';
import { Face, Notice, Panel } from '../shared/parts';
import { setTheme, useTheme } from '../shared/theme';
import { useRecords, useWorkspace } from '../workspace/workspace';

function Item({ to, icon: Icon, title, detail }: { to: string; icon: LucideIcon; title: string; detail: string }) {
  const { t } = useLanguage();
  return <Link to={to} className="row"><span className="icon-tile"><Icon aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{t(title)}</span><span className="sub truncate">{detail}</span></span><ChevronRight aria-hidden="true" className="flip text-muted" /></Link>;
}

function BusinessPanel() {
  const { t } = useLanguage();
  const { business, base, repo } = useWorkspace();
  const [form, setForm] = useState({ name: business.name, phone: business.phone, officeAddress: business.officeAddress, logoPhotoId: business.logoPhotoId });
  const { busy, error, errorOf, save, clear } = useSave();
  return <Panel title={t('Business')}>
    <form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(async () => {
      if (!form.name.trim()) throw new UserError('Type a name', 'name');
      await repo.saveBusiness({ ...form, name: form.name.trim() });
      toast.success(t('Saved'));
    }); }}>
      <FaceField base={base} id={form.logoPhotoId} onChange={(logoPhotoId) => setForm({ ...form, logoPhotoId })} label={t('Change logo')} letters={initials(form.name)} />
      <div className="grid gap-4 tab:grid-cols-[1.3fr_1fr]">
        <TextField label={t('Business name')} value={form.name} onText={(name) => setForm({ ...form, name })} error={errorOf('name')} />
        <TextField label={t('Phone')} type="tel" dir="ltr" value={form.phone} onText={(phone) => setForm({ ...form, phone })} />
      </div>
      <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={(officeAddress) => setForm({ ...form, officeAddress })} />
      {error && !errorOf('name') && <Notice tone="bad">{error}</Notice>}
      <div className="flex justify-end"><button className="btn btn-primary max-tab:w-full" disabled={busy} aria-busy={busy}>{t('Save')}</button></div>
    </form>
  </Panel>;
}

export default function Settings() {
  const { t } = useLanguage();
  const theme = useTheme();
  const { me, can, warehouses } = useWorkspace();
  const owner = can('ManageStaff');
  const units = useRecords('units', toUnit).data ?? [];
  const types = useRecords('expenseTypes', toExpenseType).data ?? [];
  const staff = useRecords('staff', toStaff).data ?? [];
  const cities = useCities().filter((c) => !c.hidden);
  return <Page title={t('Settings')} subtitle={t(owner ? 'Owner settings' : 'Your settings')}>
    <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-2">
      <div className="space-y-4">
        {me.role === 'Owner' && <BusinessPanel />}
        <Panel title={t('Account and language')}>
          <div className="space-y-4">
            <Link to="/settings/account" className="flex items-center gap-3"><Face name={me.name} /><span className="min-w-0 flex-1"><span className="block font-bold text-ink">{me.name} · {t(me.role)}</span><span className="sub" dir="ltr">{me.login}</span></span><ChevronRight aria-hidden="true" className="flip text-muted" /></Link>
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-semibold text-ink">{t('Dark mode')}</span><Chips label={t('Dark mode')} options={[['Auto', t('Auto')], ['Light', t('Light')], ['Dark', t('Dark')]] as const} value={theme} onChange={setTheme} /></div>
            <ConfirmModal title={t('Log out?')} description={t('You will need to log in again to open your businesses.')} confirmText={t('Log out')} cancelText={t('Cancel')} onConfirm={() => void logout()} component={({ open }) => <button className="btn btn-outline" onClick={open}>{t('Log out')}</button>} />
          </div>
        </Panel>
      </div>
      <div className="space-y-4">
        {(owner || can('SeeRates')) && <Panel title={t('Business setup')}>
          {owner && <>
            <Item to="/settings/units" icon={Scale} title="Units" detail={units.map((u) => (u.kg === 1 ? t(u.name) : `${t(u.name)} = ${num(u.kg)} kg`)).join(' · ')} />
            <Item to="/settings/expense-types" icon={Receipt} title="Expense types" detail={`${types.length} ${t('types')} · ${t('add your own')}`} />
            <Modal title={t('People types')} component={({ open }) => <button className="row" onClick={open}><span className="icon-tile"><Users aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block font-bold text-ink">{t('People types')}</span><span className="sub truncate">{Object.values(typePlural).slice(1, 5).map(t).join(', ')}</span></span><ChevronRight aria-hidden="true" className="flip text-muted" /></button>}>
              <div className="space-y-3"><div className="flex flex-wrap gap-2">{Object.values(typePlural).map((name) => <span key={name} className="chip cursor-default">{t(name)}</span>)}</div>
                <p className="text-sm text-muted">{t('One person can have more than one type, like a workshop that also buys. Choose it in Add person.')}</p></div>
            </Modal>
            <Item to="/warehouses" icon={Warehouse} title="Warehouses" detail={warehouses.map((w) => w.city || w.name).join(', ')} />
            <Item to="/settings/cities" icon={MapPin} title="Cities" detail={`${cities.length} ${t('cities')}`} />
          </>}
          {can('SeeRates') && can('EditPeople') && <Item to="/settings/rates" icon={Coins} title="Usual rates" detail={t('What workshops charge and buyers pay')} />}
        </Panel>}
        <Panel title={t('Safety and team')}>
          {owner && <Item to="/settings/staff" icon={ShieldCheck} title="Staff" detail={staff.length > 1 ? `${staff.filter((m) => m.role !== 'Owner').map((m) => m.name).join(', ')} · ${t('who sees what')}` : t('Add an assistant for a warehouse')} />}
          {can('Export') && <Item to="/settings/backup" icon={HardDriveDownload} title="Backup" detail={t('Download everything as Excel')} />}
          <Item to="/settings/history" icon={FileText} title="Change history" detail={t('Every edit and cancel')} />
        </Panel>
      </div>
    </div>
  </Page>;
}
