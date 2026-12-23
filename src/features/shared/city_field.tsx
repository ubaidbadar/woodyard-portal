import { useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';
import { cityList } from '../../data/lists';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { FieldShell, useFieldControl } from '../../ui/field';
import Modal from '../../ui/modal';
import { formInputBaseClasses } from '../../utils/styles';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { TextField } from './fields';
import { Mark } from './pick_people';

/** The business's cities; hidden ones stay out of the list unless already chosen. */
export function useCities() {
  const { everyone, warehouses } = useWorkspace();
  const saved = useRecords('cities', (d) => { const c = d as { id: string; name?: string; hidden?: boolean }; return { id: c.id, name: c.name ?? '', hidden: c.hidden === true }; });
  return cityList(saved.data ?? [], everyone, warehouses);
}

/** Search the city or add a new one, in one place. */
function PickCityPanel({ value, onChange, ...tools }: OverlayProps & { value: string; onChange: (city: string) => void }) {
  const { t } = useLanguage();
  const { can, repo } = useWorkspace();
  const all = useCities();
  const [words, setWords] = useState('');
  const { busy, error, save, clear } = useSave();
  const typed = words.trim();
  const cities = all.filter((city) => (!city.hidden || city.name === value) && city.name.toLowerCase().includes(typed.toLowerCase()));
  const isNew = typed !== '' && !all.some((city) => city.name.toLowerCase() === typed.toLowerCase());
  const choose = (city: string) => { onChange(city); tools.close(); };
  return <Modal {...tools} title={t('Choose city')}>
    <div className="space-y-3" onInput={clear}>
      <TextField type="search" icon={Search} aria-label={t('Find a city')} placeholder={t('Find a city or type a new one')} value={words} onText={setWords} error={error} autoFocus={all.length > 5 || !all.length} />
      {cities.length > 0 && <div>{cities.map((city) => <button key={city.name} type="button" className="row" aria-pressed={city.name === value} onClick={() => choose(city.name)}>
        <span className="flex-1 font-semibold text-ink">{city.name}</span>
        <span className="amount text-[0.8125rem] font-normal text-muted">{city.workshops + city.people || ''}</span><Mark on={city.name === value} />
      </button>)}</div>}
      {isNew && can('AddCities') && <button type="button" className="btn btn-outline w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => choose(await repo.addCity(typed, all)))}><Plus aria-hidden="true" />{t('Add city')}: {typed}</button>}
      {!cities.length && !(isNew && can('AddCities')) && <p className="py-4 text-center text-sm text-muted">{t(typed ? 'Nothing found' : 'Type the name of the city.')}</p>}
    </div>
  </Modal>;
}
const PickCity = withOverlay(PickCityPanel) as (props: { value: string; onChange: (city: string) => void; component: OverlayTrigger }) => React.ReactNode;

export default function CityField({ value, onChange, error }: { value: string; onChange: (city: string) => void; error?: string }) {
  const { t } = useLanguage();
  const { errorId, controlProps } = useFieldControl(undefined, error);
  return <FieldShell controlId={controlProps.id} errorId={errorId} label={t('City')} required error={error}>
    <PickCity value={value} onChange={onChange} component={({ open }) => <button type="button" {...controlProps} onClick={open} className={`${formInputBaseClasses} flex h-12 cursor-pointer items-center justify-between gap-2 text-start`}>
      <span className={value ? '' : 'text-subtle'}>{value || t('Choose the city')}</span><ChevronDown aria-hidden="true" className="text-muted" />
    </button>} />
  </FieldShell>;
}
