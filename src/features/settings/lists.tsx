import { useState } from 'react';
import { MapPin, Pencil, Plus } from 'lucide-react';
import { num, plural, rateText, rupees, typed } from '../../data/format';
import { dailyWage, ratePerMunn, type City, type ExpenseType, type MeasureUnit } from '../../data/model';
import { alsoCalled, completeCity, noNames } from '../../data/names';
import { toExpenseType, toUnit } from '../../data/read';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast, Toggle } from '../../ui';
import Modal from '../../ui/modal';
import { MoneyField, NumberField, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import NameFields from '../shared/name_fields';
import { Empty, PersonLine, Panel, QueryState, RowText, SaveButton, SaveError } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';
import { saveNow } from '../shared/save_now';
import IconButton from '../shared/icon_button';

function UnitPanel({ unit, all, ...tools }: OverlayProps & { unit?: MeasureUnit; all: MeasureUnit[] }) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const [name, setName] = useState(unit?.name ?? '');
  const [kg, setKg] = useState(unit ? String(unit.kg) : '');
  const saving = useSave();
  const { errorOf, save, clear } = saving;
  return <Modal {...tools} title={t(unit ? 'Edit unit' : 'Add unit')}><div onInput={clear} className="space-y-3.5">
    <TextField label={t('Name')} placeholder={t('Sack')} value={name} onText={setName} error={errorOf('name')} disabled={unit?.main} required />
    <NumberField label={t('How many kg in one')} placeholder="20" value={kg} onText={setKg} error={errorOf('kg')} required />
    <SaveError form={saving} boxes={['name', 'kg']} />
    <SaveButton form={saving} className="btn btn-primary btn-large" onClick={() => save(() => repo.saveUnit(unit?.id ?? null, name, typed(kg), all), tools.close)}>{t('Save')}</SaveButton>
  </div></Modal>;
}
const UnitModal = withOverlay(UnitPanel) as (props: { unit?: MeasureUnit; all: MeasureUnit[]; component: OverlayTrigger }) => React.ReactNode;

export function Units() {
  const { t } = useLanguage();
  const query = useRecords('units', toUnit);
  return <SettingsFrame title={t('Units')} action={<UnitModal all={query.data ?? []} component={({ open }) => <IconButton icon={Plus} label={t('Add unit')} onClick={open} />} />}><Panel rows>
    <QueryState query={query} shape="plain">{(units) => <>{[...units].sort((a, b) => Number(b.main) - Number(a.main) || a.kg - b.kg).map((u) => <div key={u.id} className="row">
      <RowText title={t(u.name)} detail={u.main && t('Main unit')} /><span className="amount">{num(u.kg)} kg</span>
      {!u.main && u.kg !== 1 && <UnitModal unit={u} all={units} component={({ open }) => <IconButton icon={Pencil} look="ghost" label={`${t('Edit')}: ${u.name}`} onClick={open} />} />}
    </div>)}<p className="py-2.5 text-sm text-muted">{t('Weights are saved in kg, so old records never change.')}</p></>}</QueryState>
  </Panel></SettingsFrame>;
}

function ExpenseTypePanel({ all, ...tools }: OverlayProps & { all: ExpenseType[] }) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const [name, setName] = useState('');
  const [urdu, setUrdu] = useState('');
  const saving = useSave({ name: !name.trim() && 'Type a name' });
  const { errorOf, save, clear } = saving;
  return <Modal {...tools} title={t('New expense type')}><div onInput={clear} className="space-y-3.5">
    <TextField label={t('Name')} placeholder={t('Diesel')} value={name} onText={setName} error={errorOf('name')} required autoFocus />
    <TextField label={t('Name in Urdu (optional)')} placeholder="ڈیزل" dir="rtl" value={urdu} onText={setUrdu} />
    <SaveError form={saving} />
    <SaveButton form={saving} className="btn btn-primary btn-large" onClick={() => save(() => repo.addExpenseType(name, urdu, all), tools.close)}>{t('Add type')}</SaveButton>
  </div></Modal>;
}
const ExpenseTypeModal = withOverlay(ExpenseTypePanel) as (props: { all: ExpenseType[]; component: OverlayTrigger }) => React.ReactNode;

export function ExpenseTypes() {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const query = useRecords('expenseTypes', toExpenseType, { order: 'order' });
  return <SettingsFrame title={t('Expense types')} action={<ExpenseTypeModal all={query.data ?? []} component={({ open }) => <IconButton icon={Plus} label={t('New type')} onClick={open} />} />}><Panel rows>
    <QueryState query={query} shape="plain">{(types) => <>{types.map((type) => <div key={type.id} className="row"><RowText title={type.name} detail={type.urdu} />
      <Toggle aria-label={`${t('Show')}: ${type.name}`} checked={type.shown} onChange={(event) => saveNow(repo.setExpenseTypeShown(type.id, event.target.checked))} /></div>)}</>}</QueryState>
    <p className="py-2.5 text-sm text-muted">{t('Turn a type off to hide it. Past entries are never lost.')}</p>
  </Panel></SettingsFrame>;
}

/** Add a city, or change the names of one. */
function CityPanel({ city, ...tools }: OverlayProps & { city?: City }) {
  const { t } = useLanguage();
  const { repo, cities } = useWorkspace();
  const [names, setNames] = useState(city?.names ?? noNames);
  const saving = useSave();
  const { busy, errorOf, save, clear } = saving;
  return <Modal {...tools} title={t(city ? 'Edit city' : 'Add city')}><div onInput={clear} className="space-y-3.5">
    <NameFields label="City name" value={names} onChange={setNames} error={errorOf('name')} onLeave={() => { if (!city) setNames(completeCity(names)); }} autoFocus />
    <SaveError form={saving} boxes={['name']} />
    {city && <p className="text-sm text-muted">{t('The new name shows on every person, workshop and warehouse there.')}</p>}
    <SaveButton form={saving} className="btn btn-primary btn-large" onClick={() => save(async () => (city ? repo.renameCity(city.id, names, cities) : repo.addCity(names, cities)), tools.close)}>{t(city ? 'Save' : 'Add city')}</SaveButton>
    {city && <button className="btn btn-ghost btn-large" disabled={busy} onClick={() => save(() => repo.setCityHidden(city.id, !city.hidden), tools.close)}>{t(city.hidden ? 'Show in lists' : 'Hide from lists')}</button>}
  </div></Modal>;
}
const CityModal = withOverlay(CityPanel) as (props: { city?: City; component: OverlayTrigger }) => React.ReactNode;

export function Cities() {
  const { t, urdu } = useLanguage();
  const { can, cities } = useWorkspace();
  const may = can('AddCities');
  return <SettingsFrame title={t('Cities')}  action={may && <CityModal component={({ open }) => <IconButton icon={Plus} label={t('Add city')} onClick={open} />} />}><Panel rows>
    {!cities.length && <Empty icon={MapPin} title={t('No cities yet')} />}
    {cities.map((city) => <div key={city.id} className="row"><span className="min-w-0 flex-1"><span className="flex flex-wrap items-baseline gap-x-2"><bdi className={`font-semibold ${city.hidden ? 'text-muted' : 'text-ink'}`}>{city.name}</bdi><bdi className="text-sm text-muted">{alsoCalled(city.names, urdu)}</bdi>{city.hidden && <span className="text-sm text-muted">· {t('Hidden')}</span>}</span>
      <span className="sub">{city.workshops} {t(plural(city.workshops, 'workshop'))} · {city.people} {t(plural(city.people, 'person', 'people'))} · {city.warehouses} {t(plural(city.warehouses, 'warehouse'))}</span></span>
      {may && <CityModal city={city} component={({ open }) => <IconButton icon={Pencil} look="ghost" label={`${t('Edit')}: ${city.name}`} onClick={open} />} />}</div>)}
  </Panel></SettingsFrame>;
}

/** Each workshop's and buyer's own rate; Stock in and Send truck fill these in. */
export function Rates() {
  const { t } = useLanguage();
  const { people, repo } = useWorkspace();
  const [typedRates, setTyped] = useState<Record<string, string>>({});
  const saving = useSave();
  const { save } = saving;
  const groups = [['Workshops: what they charge per munn', people.filter((p) => p.type === 'Workshop')], ['Buyers: what they pay per munn', people.filter((p) => p.type === 'Buyer')]] as const;
  return <FormLayout title={t('Usual rates')} back="/settings" form={saving} action={t('Save')} off={!Object.keys(typedRates).length} onSubmit={() => void save(async () => {
    for (const p of people) {
      const text = typedRates[p.id];
      if (text === undefined || dailyWage(p) !== null) continue;
      const rate = rupees(text) > 0 ? rupees(text) : null;
      if (rate !== ratePerMunn(p)) await repo.savePerson({ ...p, rate: rateText(text) });
    }
    setTyped({});
    toast.success(t('Saved'));
  })}>
    {groups.map(([title, list]) => <Panel rows key={title} title={t(title)}>
      {list.length === 0 && <p className="py-2.5 text-sm text-muted">{t('None added yet.')}</p>}
      {list.map((p) => <div key={p.id} className="row"><PersonLine person={p} detail={p.city} />
        <MoneyField bare className="w-28!" aria-label={`${t('Rate')}: ${p.name}`} value={typedRates[p.id] ?? String(ratePerMunn(p) ?? '')} onText={(text) => setTyped((old) => ({ ...old, [p.id]: text }))} /></div>)}
    </Panel>)}
  </FormLayout>;
}
