import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ChevronRight, Lock, Plus, UserRound } from 'lucide-react';
import { createStaffLogin } from '../../auth/account';
import { defaultPermissions, permissionGroups, presetOf, type Role, type StaffMember } from '../../data/model';
import { toStaff } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, PasswordInput, toast, Toggle } from '../../ui';
import { Group, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { Empty, Face, Notice, Panel, QueryState } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

export default function Staff() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { me, everyWarehouse } = useWorkspace();
  const query = useRecords('staff', toStaff);
  if (id === 'new') return <AddStaff />;
  const member = query.data?.find((m) => m.id === id);
  if (member && member.role !== 'Owner') return <Member member={member} />;
  return <SettingsFrame title={t('Staff')} subtitle={t('Who can use this business and what they see')}
    action={<Link to="/settings/staff/new" className="btn btn-outline"><Plus aria-hidden="true" />{t('Add staff')}</Link>}>
    <Panel><QueryState query={query}>{(list) => <>
      {[...list].sort((a, b) => Number(b.role === 'Owner') - Number(a.role === 'Owner')).map((m) => {
        const inside = <><Face name={m.name} /><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{m.name}{m.id === me.uid && ` · ${t('You')}`}</span><span className="sub">{[t(m.role), everyWarehouse.filter((w) => m.warehouseIds.includes(w.id)).map((w) => w.name).join(', '), m.login].filter(Boolean).join(' · ')}</span></span></>;
        return m.role === 'Owner' ? <div key={m.id} className="row">{inside}</div> : <Link key={m.id} to={`/settings/staff/${m.id}`} className="row">{inside}<ChevronRight aria-hidden="true" className="flip text-muted" /></Link>;
      })}
      {list.length <= 1 && <Empty icon={UserRound} title={t('No staff yet')} text={t('Add an assistant for a warehouse')}><Link to="/settings/staff/new" className="btn btn-primary">{t('Add staff')}</Link></Empty>}
    </>}</QueryState></Panel>
  </SettingsFrame>;
}

function AddStaff() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { warehouses, business, repo } = useWorkspace();
  const [box, setBox] = useState({ name: '', login: '', password: '' });
  const [role, setRole] = useState<Role>('Assistant');
  const [ids, setIds] = useState<string[]>(warehouses.length === 1 ? [warehouses[0]!.id] : []);
  const set = (field: keyof typeof box) => (text: string) => setBox({ ...box, [field]: text });
  const form = useSave({ name: !box.name.trim() && 'Type a name', login: !box.login.trim() && 'Type a phone number or email.', password: box.password.length < 6 && 'At least 6 letters or numbers.', warehouses: !ids.length && 'Choose at least one' });
  const { errorOf, save } = form;
  return <FormLayout title={t('Add staff')} subtitle={t('Staff log in with their own password')} back="/settings/staff" form={form} boxes={['name', 'login', 'password', 'warehouses']} action={t('Save')} bar={{ label: t('Needed'), value: t('Name, phone, password') }}
    onSubmit={() => save(async () => {
      const made = await createStaffLogin(box.login, box.password, box.name, business, role);
      await repo.addStaffDocument(made.uid, { name: box.name.trim(), login: made.login, role, permissions: defaultPermissions(role) }, ids);
      toast.success(`${box.name.trim()} · ${t('Saved')}`);
      void navigate(`/settings/staff/${made.uid}`, { replace: true });
    })}>
    <Panel><div className="space-y-3.5">
      <TextField label={t('Name')} placeholder={t('Full name')} value={box.name} onText={set('name')} error={errorOf('name')} required autoFocus />
      <TextField label={t('Phone or email')} dir="ltr" autoComplete="off" placeholder="0300 1234567" hint={t('They log in with this and the password below.')} value={box.login} onText={set('login')} error={errorOf('login')} required />
      <PasswordInput label={t('Password for them')} icon={Lock} autoComplete="new-password" hint={t('At least 6 letters or numbers.')} value={box.password} onChange={(event) => set('password')(event.target.value)} error={errorOf('password')} required />
    </div></Panel>
    <Panel><div className="space-y-3.5">
      <Group label={t('Start from')}><Chips label={t('Start from')} options={[['Assistant', t('Assistant')], ['Manager', t('Manager')]] as const} value={role as 'Assistant' | 'Manager'} onChange={setRole} /></Group>
      {warehouses.length > 1 && <Group label={t('Warehouses they can use')} error={errorOf('warehouses')}><Chips label={t('Warehouses they can use')} options={warehouses.map((w) => [w.id, w.name] as const)} value={ids} onChange={(id) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])} /></Group>}
      <Notice icon={Lock} title={t('Permissions')}>{t(role === 'Assistant' ? 'Adds stock, trucks, payments and expenses. Sees no totals.' : 'Sees and does everything except owner tools.')} {t('You can change each switch after saving.')}</Notice>
    </div></Panel>
  </FormLayout>;
}

/** Every switch saves at once and reaches their phone too. */
function Member({ member: m }: { member: StaffMember }) {
  const { t } = useLanguage();
  const { warehouses, cities: saved, repo, me } = useWorkspace();
  const cities = saved.filter((city) => !city.hidden || m.cities.includes(city.id));
  const preset = presetOf(m.permissions);
  const save = (work: Promise<unknown>) => void work.catch(() => toast.error(t('Could not save. Try again.')));
  const flip = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  return <SettingsFrame title={m.name} subtitle={[t(m.role), m.login].join(' · ')} back="/settings/staff" action={<Link to="/settings/staff" replace className="btn btn-outline max-desk:hidden">{t('All staff')}</Link>}>
    <div className="grid items-start gap-4 *:min-w-0 xl:grid-cols-2">
      <Panel title={t('What they see')}><div className="space-y-5">
        <Group label={t('Preset')}><Chips label={t('Preset')} options={[['Assistant', t('Assistant')], ['Manager', t('Manager')], ...(preset ? [] : [['Custom', t('Custom')] as const])] as const} value={preset ?? 'Custom'} onChange={(role) => { if (role === 'Assistant' || role === 'Manager') save(repo.setPermissions(m.id, defaultPermissions(role))); }} /></Group>
        {warehouses.length > 1 && <Group label={t('Warehouses they can use')}><Chips label={t('Warehouses they can use')} options={warehouses.map((w) => [w.id, w.name] as const)} value={m.warehouseIds} onChange={(id) => save(repo.setStaffScope(m.id, { warehouseIds: flip(m.warehouseIds, id) }))} /></Group>}
        {cities.length > 1 && <Group label={t('Cities they see (none chosen = all)')}><Chips label={t('Cities')} options={cities.map((c) => [c.id, c.name] as const)} value={m.cities} onChange={(city) => save(repo.setStaffScope(m.id, { cities: flip(m.cities, city) }))} /></Group>}
      </div></Panel>
      {permissionGroups.map((group) => <Panel key={group.title} title={t(group.title)}>
        {group.note && <p className="mb-2 text-sm text-muted">{t(group.note)}</p>}
        {group.items.map(([key, label, detail]) => <div key={key} className="row"><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{t(label)}</span><span className="sub">{t(detail)}</span></span>
          <Toggle aria-label={t(label)} disabled={m.id === me.uid} checked={m.permissions.includes(key)} onChange={(event) => save(repo.setPermission(m.id, key, event.target.checked))} /></div>)}
      </Panel>)}
    </div>
  </SettingsFrame>;
}
