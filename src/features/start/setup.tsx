import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Plus } from 'lucide-react';
import { munn, rs, typed } from '../../data/format';
import { blankWarehouse, hasType, KG_PER_MUNN, UserError } from '../../data/model';
import useLeave from '../../hooks/useLeave';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import CityField from '../shared/city_field';
import { NumberField, TextField } from '../shared/fields';
import { Face, Notice, Panel } from '../shared/parts';
import QuickPersonFields, { blankQuick, nameOf, saveQuick } from '../shared/quick_person_fields';
import AuthFrame from '../auth/auth_frame';
import InChargeField from '../stock/in_charge_field';
import { BusinessMark } from '../workspace/shell';
import { useWorkspace } from '../workspace/workspace';
import LogOutButton from '../shared/log_out_button';
import SetupSteps from './setup_steps';

type StepKey = 'labourers' | 'warehouses' | 'workshops';
interface Step { key: StepKey; title: string; hint: string; one: string; add: string; needed?: boolean }

/**
 * Steps 2 to 4; step 1, the business itself, is new_business.tsx. Labourers and workshops can also be added while saving a
 * stock in; a warehouse cannot, so that step is needed.
 */
const steps: [Step, Step, Step] = [
  { key: 'labourers', title: 'Who works for you?', hint: 'Add your labourers one by one. Only the name is needed.', one: 'New labourer', add: 'Add labourer' },
  { key: 'warehouses', title: 'Where do you keep the sawdust?', hint: 'Add at least one. Every stock in goes to a warehouse.', one: 'New warehouse', add: 'Add warehouse', needed: true },
  { key: 'workshops', title: 'Which workshops do you buy from?', hint: 'Their price fills in by itself on every stock in.', one: 'New workshop', add: 'Add workshop' },
];

interface Item { id: string; name: string; photo: string | null; detail: string; edit: string }
/** "Rs 80,000" stays on one line. */
const line = (...parts: (string | null | false)[]) => parts.filter(Boolean).join(' · ').replace(/Rs (?=\d)/g, 'Rs\u00a0');

/** What each step already has. */
function useAdded(): Record<StepKey, Item[]> {
  const { t } = useLanguage();
  const { everyone, warehouses } = useWorkspace();
  return {
    labourers: everyone.filter((p) => hasType(p, 'Labourer')).map((p) => ({ id: p.id, name: p.name, photo: p.photo, detail: line(p.phone, p.city, p.rate), edit: `/people/${p.id}/edit` })),
    warehouses: warehouses.map((w) => ({ id: w.id, name: w.name, photo: w.photo, detail: line(w.city, `${munn(w.stockKg)} ${t('munn')}`, w.inCharge), edit: `/warehouses/${w.id}/edit` })),
    workshops: everyone.filter((p) => p.type === 'Workshop').map((p) => ({ id: p.id, name: p.name, photo: p.photo, detail: line(p.city, p.rate, p.advanceGiven > 0 && rs(p.advanceGiven)), edit: `/workshops/${p.id}/edit` })),
  };
}

/** "Edit" opens the full form, where a photo, address and the rest can be added. */
function AddedList({ items }: { items: Item[] }) {
  const { t } = useLanguage();
  return <Panel title={t('Added')} action={<span className="amount text-muted">{items.length}</span>}>
    {items.map((item) => <div key={item.id} className="row">
      <Face name={item.name} photo={item.photo} />
      <span className="min-w-0 flex-1"><span className="block font-bold text-ink"><bdi>{item.name}</bdi></span><span className="sub"><bdi>{item.detail}</bdi></span></span>
      <Link to={item.edit} className="btn btn-text" aria-label={`${t('Edit')} ${item.name}`}>{t('Edit')}</Link>
    </div>)}
  </Panel>;
}

/**
 * The first visit to a new business: labourers, then warehouses, then workshops. Each step is one small form that empties
 * after "Add", with everything added so far below it. Every "Add" is saved at once, so closing the page loses nothing.
 */
export default function Setup() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const leave = useLeave();
  const { business, repo } = useWorkspace();
  const added = useAdded();
  const { step: asking } = useParams();
  // The step is in the address, so the browser's Back works; without one it opens on the last step with something in it.
  const [first] = useState(() => (!added.warehouses.length ? 0 : added.workshops.length ? 2 : 1));
  const asked = steps.findIndex((one) => one.key === asking);
  // Typing a later step into the address does not get past the warehouse.
  const index = asked < 0 ? first : Math.min(added.warehouses.length ? 2 : 1, asked);
  const step = steps[index] ?? steps[0];
  const items = added[step.key];

  const empty = { ...blankQuick(business.cityId), stock: '', inCharge: null as string | null };
  const [form, setForm] = useState(empty);
  const set = (part: Partial<typeof form>) => setForm({ ...form, ...part });
  const { busy, error, errorOf, save, clear } = useSave();
  const fields = useRef<HTMLDivElement>(null);
  const written = nameOf(form) !== '';

  function go(to: number) {
    setForm(empty);
    clear();
    void navigate('/setup/' + steps[to]!.key);
  }
  function goBack() {
    setForm(empty);
    clear();
    leave('/setup/' + steps[index - 1]!.key);
  }
  async function next() {
    if (index < steps.length - 1) return go(index + 1);
    // Every /setup address leads Home once this is saved (workspace/pages.tsx).
    await repo.finishSetup();
  }
  async function add() {
    if (step.key === 'labourers') await saveQuick(repo, 'Labourer', form);
    else if (step.key === 'workshops') await saveQuick(repo, 'Workshop', form);
    else if (!written) throw new UserError('Type a name', 'name');
    else if (!form.cityId) throw new UserError('Choose the city', 'city');
    else await repo.saveWarehouse({ ...blankWarehouse, name: nameOf(form), cityId: form.cityId, inCharge: form.inCharge }, typed(form.stock) * KG_PER_MUNN);
    // Labourers usually earn the same, so the wage stays for the next one.
    setForm({ ...empty, rate: step.key === 'labourers' ? form.rate : '' });
    fields.current?.querySelector('input')?.focus();
  }
  /** "Next" also saves what is typed but not added yet. */
  const finish = () => save(async () => { if (written) await add(); await next(); });

  return <AuthFrame title={t(step.title)} hint={t(step.hint)} back={index > 0 ? goBack : undefined} action={<>
    {!step.needed && items.length === 0 && <button type="button" className="btn btn-text" disabled={busy} onClick={() => save(next)}>{t('Skip')}</button>}<LogOutButton /></>}
    mark={<span className="flex min-w-0 items-center gap-2.5"><BusinessMark className="size-10 text-sm" /><strong className="min-w-0 truncate text-lg">{business.name}</strong></span>}>
    <SetupSteps step={index + 2} />
    <form noValidate onInput={clear} onSubmit={(event) => { event.preventDefault(); void save(add); }}>
      <Panel title={t(step.one)}>
        <div ref={fields} className="space-y-4">
          {step.key === 'warehouses' ? <>
            <TextField label={t('Warehouse name')} placeholder={t('Main warehouse')} value={form.names.en} onText={(en) => set({ names: { en, ur: '' } })} error={errorOf('name')} required autoFocus />
            <NumberField label={t('Stock there now (munn)')} value={form.stock} onText={(stock) => set({ stock })} />
            <CityField value={form.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
            <InChargeField value={form.inCharge} onChange={(inCharge) => set({ inCharge })} />
          </> : <QuickPersonFields key={step.key} type={step.key === 'labourers' ? 'Labourer' : 'Workshop'} form={form} onForm={set} errorOf={errorOf} />}
          {error && !['name', 'city', 'phone'].some(errorOf) && <Notice tone="bad">{error}</Notice>}
          <button className="btn btn-outline w-full" disabled={busy}><Plus aria-hidden="true" />{t(step.add)}</button>
        </div>
      </Panel>
    </form>
    {items.length > 0 && <AddedList items={items} />}
    <button type="button" className="btn btn-primary btn-large" disabled={busy || (!written && !items.length)} aria-busy={busy} onClick={finish}>{t(index === 2 ? 'Finish' : 'Next')}</button>
  </AuthFrame>;
}
