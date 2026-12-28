import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Plus } from 'lucide-react';
import { munn, rs, typed } from '../../data/format';
import { blankWarehouse, KG_PER_MUNN, UserError } from '../../data/model';
import useLeave from '../../hooks/useLeave';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import CityField from '../shared/city_field';
import { NumberField, TextField } from '../shared/fields';
import { Face, Panel, SaveButton, SaveError } from '../shared/parts';
import QuickPersonFields, { blankQuick, nameOf, saveQuick } from '../shared/quick_person_fields';
import InChargeField from '../stock/in_charge_field';
import BusinessMark from '../workspace/business_mark';
import { useWorkspace } from '../workspace/workspace';
import IconButton from '../shared/icon_button';
import { Card } from '../../ui';
import SetupFrame from './setup_frame';
import useFields from '../../hooks/useFields';

type StepKey = 'warehouses' | 'workshops';
interface Step { key: StepKey; title: string; hint: string; one: string; add: string; needed?: boolean }

/**
 * Steps 2 and 3; step 1, the business itself, is new_business.tsx. Workshops can also be added while saving a stock in, as
 * labourers are; a warehouse cannot, so that step is needed.
 */
const steps: [Step, Step] = [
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
    warehouses: warehouses.map((w) => ({ id: w.id, name: w.name, photo: w.photo, detail: line(w.city, `${munn(w.stockKg)} ${t('munn')}`, w.inCharge), edit: `/warehouses/${w.id}/edit` })),
    workshops: everyone.filter((p) => p.type === 'Workshop').map((p) => ({ id: p.id, name: p.name, photo: p.photo, detail: line(p.city, p.rate, p.advanceGiven > 0 && rs(p.advanceGiven)), edit: `/workshops/${p.id}/edit` })),
  };
}

/** "Edit" opens the full form, where a photo, address and the rest can be added. */
function AddedList({ items }: { items: Item[] }) {
  const { t } = useLanguage();
  return <Panel rows title={t('Added')} action={<span className="amount text-muted">{items.length}</span>}>
    {items.map((item) => <div key={item.id} className="row">
      <Face name={item.name} photo={item.photo} />
      <span className="min-w-0 flex-1"><span className="block font-semibold text-ink"><bdi>{item.name}</bdi></span><span className="sub"><bdi>{item.detail}</bdi></span></span>
      <Link to={item.edit} className="btn btn-text" aria-label={`${t('Edit')} ${item.name}`}>{t('Edit')}</Link>
    </div>)}
  </Panel>;
}

/**
 * The first visit to a new business: warehouses, then workshops. Each step is one small form that empties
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
  const [first] = useState(() => (added.workshops.length ? 1 : 0));
  const asked = steps.findIndex((one) => one.key === asking);
  // Typing a later step into the address does not get past the warehouse.
  const index = added.warehouses.length ? (asked < 0 ? first : asked) : 0;
  const step = steps[index] ?? steps[0];
  const items = added[step.key];

  const empty = { ...blankQuick(business.cityId), stock: '', inCharge: null as string | null };
  const [form, set] = useFields(empty);
  const saving = useSave();
  const { busy, errorOf, save, clear } = saving;
  const fields = useRef<HTMLDivElement>(null);
  const written = nameOf(form) !== '';

  function go(to: number) {
    set(empty);
    clear();
    void navigate('/setup/' + steps[to]!.key);
  }
  function goBack() {
    set(empty);
    clear();
    leave('/setup/' + steps[index - 1]!.key);
  }
  async function next() {
    if (index < steps.length - 1) return go(index + 1);
    // Every /setup address leads Home once this is saved (workspace/pages.tsx).
    await repo.finishSetup();
  }
  async function add() {
    if (step.key === 'workshops') await saveQuick(repo, 'Workshop', form);
    else if (!written) throw new UserError('Type a name', 'name');
    else if (!form.cityId) throw new UserError('Choose the city', 'city');
    else await repo.saveWarehouse({ ...blankWarehouse, name: nameOf(form), cityId: form.cityId, inCharge: form.inCharge }, typed(form.stock) * KG_PER_MUNN);
    set(empty);
    fields.current?.querySelector('input')?.focus();
  }
  /** "Next" also saves what is typed but not added yet. */
  const finish = () => save(async () => { if (written) await add(); await next(); });

  return <SetupFrame step={index + 2} title={t(step.title)} hint={t(step.hint)} back={index > 0 ? goBack : undefined}
    top={<><BusinessMark className="size-9" /><strong className="min-w-0 truncate text-xl">{business.name}</strong></>}
    skip={!step.needed && items.length === 0 && <button type="button" className="btn btn-text min-h-11 px-2 text-accent" disabled={busy} onClick={() => save(next)}>{t('Skip')}</button>}
    button={<SaveButton form={saving} type="button" className="btn btn-primary btn-large" off={!written && !items.length} onClick={finish}>{t(index === steps.length - 1 ? 'Finish' : 'Next')}</SaveButton>}>
    <form noValidate onInput={clear} onSubmit={(event) => { event.preventDefault(); void save(add); }}>
      <Card><div ref={fields} className="space-y-3.5">
        {/* The button may be taller than the words without pushing the card apart. */}
        <div className="flex h-6 items-center justify-between gap-3"><h2 className="text-row font-bold">{t(step.one)}</h2><IconButton icon={Plus} look="end" type="submit" label={t(step.add)} disabled={busy} /></div>
        {step.key === 'warehouses' ? <>
          <TextField label={t('Warehouse name')} placeholder={t('Main warehouse')} value={form.names.en} onText={(en) => set({ names: { en, ur: '' } })} error={errorOf('name')} required autoFocus />
          <div className="grid grid-cols-2 items-start gap-2.5">
            <NumberField label={t('Stock now')} rightElement={<span className="text-muted">{t('munn')}</span>} className="pe-16!" value={form.stock} onText={(stock) => set({ stock })} />
            <CityField value={form.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
          </div>
          <InChargeField value={form.inCharge} onChange={(inCharge) => set({ inCharge })} />
        </> : <QuickPersonFields type="Workshop" form={form} onForm={set} errorOf={errorOf} />}
        <SaveError form={saving} boxes={['name', 'city', 'phone']} />
      </div></Card>
    </form>
    {items.length > 0 && <AddedList items={items} />}
  </SetupFrame>;
}
