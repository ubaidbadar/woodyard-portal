import { useState } from 'react';
import { cityList } from '../../data/lists';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal, Select } from '../../ui';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { TextField } from './fields';

/** The business's cities; hidden ones stay out of the list unless already chosen. */
export function useCities() {
  const { everyone, warehouses } = useWorkspace();
  const saved = useRecords('cities', (d) => { const c = d as { id: string; name?: string; hidden?: boolean }; return { id: c.id, name: c.name ?? '', hidden: c.hidden === true }; });
  return cityList(saved.data ?? [], everyone, warehouses);
}

export default function CityField({ value, onChange, error }: { value: string; onChange: (city: string) => void; error?: string }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const cities = useCities().filter((city) => !city.hidden || city.name === value);
  const options = [...cities.map((c) => c.name), ...(value && !cities.some((c) => c.name === value) ? [value] : [])];
  return <div className="flex items-end gap-2">
    <Select label={t('City')} placeholder={t('Choose the city')} required value={value} error={error} options={options.map((name) => ({ value: name, label: name }))} onChange={(event) => onChange(event.target.value)} />
    {can('AddCities') && <Modal title={t('Add city')} component={({ open }) => <button type="button" className="btn btn-outline shrink-0" onClick={open}>{t('Add')}</button>}><NewCity onAdded={onChange} /></Modal>}
  </div>;
}

function NewCity({ onAdded }: { onAdded: (name: string) => void }) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const all = useCities();
  const [name, setName] = useState('');
  const [added, setAdded] = useState('');
  const { busy, error, save } = useSave();
  return <div className="space-y-4">
    <TextField label={t('City name')} value={name} onText={setName} error={error} autoFocus />
    {added && <p role="status" className="text-sm text-accent">{t('Added')}: {added}</p>}
    <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => { const saved = await repo.addCity(name, all); onAdded(saved); setAdded(saved); setName(''); })}>{t('Add city')}</button>
  </div>;
}
