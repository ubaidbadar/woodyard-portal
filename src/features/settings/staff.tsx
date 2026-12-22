import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ChevronRight, Plus, UserRound } from 'lucide-react';
import { createStaffLogin } from '../../auth/account';
import { defaultPermissions, permissionGroups, presetOf, UserError, type Role, type StaffMember } from '../../data/model';
import { toStaff } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, PasswordInput, toast, Toggle } from '../../ui';
import { useCities } from '../shared/city_field';
import { Group, TextField } from '../shared/fields';
import FormPage from '../shared/form_page';
import Page from '../shared/page';
import { Empty, Face, Panel, QueryState } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';

export default function Staff() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { me } = useWorkspace();
  const query = useRecords('staff', toStaff);
  if (id === 'new') return <AddStaff />;
  const member = query.data?.find((m) => m.id === id);
  if (member && member.role !== 'Owner') return <Member member={member} />;
  return <Page title={t('Staff')} subtitle={t('Who can use this business and what they see')} back="/settings"
    actions={<Link to="/settings/staff/new" className="btn btn-outline btn-icon shrink-0" aria-label={t('Add staff')} title={t('Add staff')}><Plus aria-hidden="true" /></Link>}>
    <div className="max-w-2xl"><Panel><QueryState query={query}>{(list) => <>
      {[...list].sort((a, b) => Number(b.role === 'Owner') - Number(a.role === 'Owner')).map((m) => {
        const inside = <><Face name={m.name} /><span className="min-w-0 flex-1"><span className="block font-bold text-ink">{m.name}{m.id === me.uid && ` · ${t('You')}`}</span><span className="sub">{[t(m.role), m.warehouses, m.login].filter(Boolean).join(' · ')}</span></span></>;
        return m.role === 'Owner' ? <div key={m.id} className="row">{inside}</div> : <Link key={m.id} to={`/settings/staff/${m.id}`} className="row">{inside}<ChevronRight aria-hidden="true" className="flip text-muted" /></Link>;
      })}
      {list.length <= 1 && <Empty icon={UserRound} title={t('No staff yet')} text={t('Add an assistant for a warehouse')}><Link to="/settings/staff/new" className="btn btn-primary">{t('Add staff')}</Link></Empty>}
    </>}</QueryState></Panel></div>
  </Page>;
}

function AddStaff() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { warehouses, business, repo } = useWorkspace();
  const [form, setForm] = useState({ name: '', login: '', password: '' });
  const [role, setRole] = useState<Role>('Assistant');
  const [ids, setIds] = useState<string[]>(warehouses.length === 1 ? [warehouses[0]!.id] : []);
  const { busy, error, errorOf, save, clear } = useSave();
  const set = (field: keyof typeof form) => (text: string) => setForm({ ...form, [field]: text });
  return <FormPage title={t('Add staff')} back="/settings/staff" note="They log in with this phone or email" busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    if (!form.name.trim()) throw new UserError('Type a name', 'name');
    if (!ids.length) throw new UserError('Choose at least one', 'warehouses');
    const made = await createStaffLogin(form.login, form.password, form.name, business, role);
    await repo.addStaffDocument(made.uid, { name: form.name.trim(), login: made.login, role, permissions: defaultPermissions(role) }, ids);
    toast.success(`${form.name.trim()} · ${t('Saved')}`);
    void navigate(`/settings/staff/${made.uid}`, { replace: true });
  })}>
    <TextField label={t('Name')} value={form.name} onText={set('name')} error={errorOf('name')} required />
    <div className="grid gap-4 tab:grid-cols-2">
      <TextField label={t('Phone or email')} dir="ltr" autoComplete="off" placeholder="0300 1234567" value={form.login} onText={set('login')} error={errorOf('login')} required />
      <PasswordInput label={t('Password')} autoComplete="new-password" value={form.password} onChange={(event) => set('password')(event.target.value)} error={errorOf('password')} required />
    </div>
    <Group label={t('Role')}><Chips label={t('Role')} options={[['Assistant', t('Assistant')], ['Manager', t('Manager')]] as const} value={role as 'Assistant' | 'Manager'} onChange={setRole} />
      <p className="text-sm text-muted">{t(role === 'Assistant' ? 'Adds stock, trucks, payments and expenses. Sees no totals.' : 'Sees and does everything except owner tools.')}</p></Group>
    <Group label={t('Warehouses they can use')} error={errorOf('warehouses')}><Chips wrap label={t('Warehouses they can use')} options={warehouses.map((w) => [w.id, w.name] as const)} value={ids} onChange={(id) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])} /></Group>
  </FormPage>;
}

/** Every switch saves at once and reaches their phone too. */
function Member({ member: m }: { member: StaffMember }) {
  const { t } = useLanguage();
  const { warehouses, repo, me } = useWorkspace();
  const cities = useCities();
  const preset = presetOf(m.permissions);
  const save = (work: Promise<unknown>) => void work.catch(() => toast.error(t('Could not save. Try again.')));
  const flip = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  return <Page title={m.name} subtitle={[t(m.role), m.login].join(' · ')} back="/settings/staff">
    <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-2">
      <Panel title={t('What they see')}><div className="space-y-5">
        <Group label={t('Preset')}><Chips label={t('Preset')} options={[['Assistant', t('Assistant')], ['Manager', t('Manager')], ...(preset ? [] : [['Custom', t('Custom')] as const])] as const} value={preset ?? 'Custom'} onChange={(role) => { if (role === 'Assistant' || role === 'Manager') save(repo.setPermissions(m.id, defaultPermissions(role))); }} /></Group>
        <Group label={t('Warehouses they can use')}><Chips wrap label={t('Warehouses they can use')} options={warehouses.map((w) => [w.id, w.name] as const)} value={m.warehouseIds} onChange={(id) => save(repo.setStaffScope(m.id, { warehouseIds: flip(m.warehouseIds, id) }))} /></Group>
        <Group label={t('Cities they see (none chosen = all)')}><Chips wrap label={t('Cities')} options={cities.map((c) => [c.name, c.name] as const)} value={m.cities} onChange={(city) => save(repo.setStaffScope(m.id, { cities: flip(m.cities, city) }))} /></Group>
      </div></Panel>
      {permissionGroups.map((group) => <Panel key={group.title} title={t(group.title)}>
        {group.note && <p className="mb-2 text-sm text-muted">{t(group.note)}</p>}
        {group.items.map(([key, label, detail]) => <div key={key} className="row"><span className="min-w-0 flex-1"><span className="block font-bold text-ink">{t(label)}</span><span className="sub">{t(detail)}</span></span>
          <Toggle aria-label={t(label)} disabled={m.id === me.uid} checked={m.permissions.includes(key)} onChange={(event) => save(repo.setPermission(m.id, key, event.target.checked))} /></div>)}
      </Panel>)}
    </div>
  </Page>;
}
