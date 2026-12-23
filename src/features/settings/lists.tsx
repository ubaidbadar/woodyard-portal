import { useState } from 'react';
import { MapPin, Pencil, Plus } from 'lucide-react';
import { num, plural, rateText, rupees, typed } from '../../data/format';
import { dailyWage, ratePerMunn, type City, type MeasureUnit } from '../../data/model';
import { alsoCalled, completeCity, noNames } from '../../data/names';
import { toExpenseType, toUnit } from '../../data/read';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { languageStore, useLanguage } from '../../i18n/language';
import { toast, Toggle } from '../../ui';
import Modal from '../../ui/modal';
import { NumberField, TextField } from '../shared/fields';
import NameFields from '../shared/name_fields';
import { Empty, Face, Notice, Panel, QueryState } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

const sayFailed = (promise: Promise<unknown>) => void promise.catch(() => toast.error(languageStore.get().t('Could not save. Try again.')));

function UnitPanel({ unit, all, ...tools }: OverlayProps & { unit?: MeasureUnit; all: MeasureUnit[] }) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const [name, setName] = useState(unit?.name ?? '');
  const [kg, setKg] = useState(unit ? String(unit.kg) : '');
  const { busy, errorOf, error, save, clear } = useSave();
  return <Modal {...tools} title={t(unit ? 'Edit unit' : 'Add unit')}><div onInput={clear} className="space-y-4">
    <TextField label={t('Name')} value={name} onText={setName} error={errorOf('name')} disabled={unit?.main} />
    <NumberField label={t('Weight in kg')} value={kg} onText={setKg} error={errorOf('kg')} />
    {error && !errorOf('name') && !errorOf('kg') && <Notice tone="bad">{error}</Notice>}
    <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(() => repo.saveUnit(unit?.id ?? null, name, typed(kg), all), tools.close)}>{t('Save')}</button>
  </div></Modal>;
}
const UnitModal = withOverlay(UnitPanel) as (props: { unit?: MeasureUnit; all: MeasureUnit[]; component: OverlayTrigger }) => React.ReactNode;

export function Units() {
  const { t } = useLanguage();
  const query = useRecords('units', toUnit);
  return <SettingsFrame title={t('Units')} action={<UnitModal all={query.data ?? []} component={({ open }) => <button className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t('Add unit')}</button>} />}><Panel>
    <QueryState query={query}>{(units) => <>{[...units].sort((a, b) => Number(b.main) - Number(a.main) || a.kg - b.kg).map((u) => <div key={u.id} className="row">
      <span className="flex-1"><span className="font-semibold text-ink">{t(u.name)}</span>{u.main && <span className="sub">{t('Main unit')}</span>}</span><span className="amount">{num(u.kg)} kg</span>
      {!u.main && u.kg !== 1 && <UnitModal unit={u} all={units} component={({ open }) => <button className="btn btn-ghost btn-icon" aria-label={`${t('Edit')}: ${u.name}`} onClick={open}><Pencil aria-hidden="true" /></button>} />}
    </div>)}<p className="pt-3 text-sm text-muted">{t('Weights are saved in kg, so old records never change.')}</p></>}</QueryState>
  </Panel></SettingsFrame>;
}

export function ExpenseTypes() {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const query = useRecords('expenseTypes', toExpenseType, { order: 'order' });
  const [name, setName] = useState('');
  const [urdu, setUrdu] = useState('');
  const { busy, error, save, clear } = useSave();
  return <SettingsFrame title={t('Expense types')} subtitle={t('Turn a type off to hide it. Past entries are never lost.')}><Panel>
    <form onInput={clear} className="mb-3 grid items-end gap-3 tab:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => { event.preventDefault(); void save(() => repo.addExpenseType(name, urdu, query.data ?? []), () => { setName(''); setUrdu(''); }); }}>
      <TextField label={t('New type')} value={name} onText={setName} /><TextField label={t('In Urdu (optional)')} dir="rtl" value={urdu} onText={setUrdu} />
      <button className="btn btn-primary" disabled={busy || !name.trim()} aria-busy={busy}>{t('Add')}</button>
    </form>
    {error && <Notice tone="bad">{error}</Notice>}
    <QueryState query={query}>{(types) => <>{types.map((type) => <div key={type.id} className="row"><span className="flex-1"><span className="font-semibold text-ink">{type.name}</span><span className="sub">{type.urdu}</span></span>
      <Toggle aria-label={`${t('Show')}: ${type.name}`} checked={type.shown} onChange={(event) => sayFailed(repo.setExpenseTypeShown(type.id, event.target.checked))} /></div>)}</>}</QueryState>
  </Panel></SettingsFrame>;
}

/** Add a city, or change the names of one. */
function CityPanel({ city, ...tools }: OverlayProps & { city?: City }) {
  const { t } = useLanguage();
  const { repo, cities } = useWorkspace();
  const [names, setNames] = useState(city?.names ?? noNames);
  const { busy, error, errorOf, save, clear } = useSave();
  return <Modal {...tools} title={t(city ? 'Edit city' : 'Add city')}><div onInput={clear} className="space-y-4">
    <NameFields label="City name" value={names} onChange={setNames} error={errorOf('name')} onLeave={() => { if (!city) setNames(completeCity(names)); }} autoFocus />
    {error && !errorOf('name') && <Notice tone="bad">{error}</Notice>}
    {city && <p className="text-sm text-muted">{t('The new name shows on every person, workshop and warehouse there.')}</p>}
    <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => (city ? repo.renameCity(city.id, names, cities) : repo.addCity(names, cities)), tools.close)}>{t(city ? 'Save' : 'Add city')}</button>
    {city && <button className="btn btn-ghost w-full" disabled={busy} onClick={() => save(() => repo.setCityHidden(city.id, !city.hidden), tools.close)}>{t(city.hidden ? 'Show in lists' : 'Hide from lists')}</button>}
  </div></Modal>;
}
const CityModal = withOverlay(CityPanel) as (props: { city?: City; component: OverlayTrigger }) => React.ReactNode;

export function Cities() {
  const { t, urdu } = useLanguage();
  const { can, cities } = useWorkspace();
  const may = can('AddCities');
  return <SettingsFrame title={t('Cities')} subtitle={t('People and workshops pick from this list')}
    action={may && <CityModal component={({ open }) => <button className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t('Add city')}</button>} />}><Panel>
    {!cities.length && <Empty icon={MapPin} title={t('No cities yet')} />}
    {cities.map((city) => <div key={city.id} className="row"><span className="min-w-0 flex-1"><span className="flex flex-wrap items-baseline gap-x-2"><bdi className={`font-bold ${city.hidden ? 'text-muted' : 'text-ink'}`}>{city.name}</bdi><bdi className="text-sm text-muted">{alsoCalled(city.names, urdu)}</bdi>{city.hidden && <span className="text-sm text-muted">· {t('Hidden')}</span>}</span>
      <span className="sub">{city.workshops} {t(plural(city.workshops, 'workshop'))} · {city.people} {t(plural(city.people, 'person', 'people'))} · {city.warehouses} {t(plural(city.warehouses, 'warehouse'))}</span></span>
      {may && <CityModal city={city} component={({ open }) => <button className="btn btn-ghost btn-icon" aria-label={`${t('Edit')}: ${city.name}`} onClick={open}><Pencil aria-hidden="true" /></button>} />}</div>)}
  </Panel></SettingsFrame>;
}

/** Each workshop's and buyer's own rate; Stock in and Send truck fill these in. */
export function Rates() {
  const { t } = useLanguage();
  const { people, repo } = useWorkspace();
  const [typedRates, setTyped] = useState<Record<string, string>>({});
  const { busy, error, save, clear } = useSave();
  const groups = [['Workshops: what they charge per munn', people.filter((p) => p.type === 'Workshop')], ['Buyers: what they pay per munn', people.filter((p) => p.type === 'Buyer')]] as const;
  return <SettingsFrame title={t('Usual rates')} subtitle={t('What workshops charge and buyers pay')}>
    <form onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(async () => {
      for (const p of people) {
        const text = typedRates[p.id];
        if (text === undefined || dailyWage(p) !== null) continue;
        const rate = rupees(text) > 0 ? rupees(text) : null;
        if (rate !== ratePerMunn(p)) await repo.savePerson({ ...p, rate: rateText(text) });
      }
      setTyped({});
      toast.success(t('Saved'));
    }); }}>
      <div className="grid items-start gap-4 *:min-w-0 xl:grid-cols-2">{groups.map(([title, list]) => <Panel key={title} title={t(title)}>
        {list.length === 0 && <p className="text-sm text-muted">{t('None added yet.')}</p>}
        {list.map((p) => <div key={p.id} className="row"><Face name={p.name} photo={p.photo} /><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{p.name}</span><span className="sub">{p.city}</span></span>
          <span className="w-28"><NumberField aria-label={`${t('Rate')}: ${p.name}`} placeholder="Rs" value={typedRates[p.id] ?? String(ratePerMunn(p) ?? '')} onText={(text) => setTyped({ ...typedRates, [p.id]: text })} /></span></div>)}
      </Panel>)}</div>
      {error && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary max-tab:w-full" disabled={busy || !Object.keys(typedRates).length} aria-busy={busy}>{t('Save rates')}</button>
    </form>
  </SettingsFrame>;
}
