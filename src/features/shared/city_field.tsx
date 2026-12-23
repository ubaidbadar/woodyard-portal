import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { alsoCalled, cityIdeas, completeCity, fold, namesMatch, noNames, sameNames, shown, tidy, toNames, type Names } from '../../data/names';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import { useWorkspace } from '../workspace/workspace';
import { SaveButton, SaveError, TextField } from './basics';
import ChooseBox from './choose_box';
import NameFields from './name_fields';
import { Mark } from './pick_people';

interface Choice { id: string; names: Names; uses?: number }
interface PickCityProps {
  /** The business's own cities; well-known ones follow under them. */
  cities: Choice[];
  chosen: string;
  onChoose: (id: string) => void;
  /** Saves a new city and chooses it. Not given to someone who may only pick. */
  onAdd?: (names: Names) => Promise<unknown>;
}

const IDEAS = 8;

function CityRow({ names, uses, on, disabled, onClick }: { names: Names; uses?: number; on?: boolean; disabled?: boolean; onClick: () => void }) {
  const { urdu } = useLanguage();
  return <button type="button" className="row" aria-pressed={on} disabled={disabled} onClick={onClick}>
    <span className="flex min-w-0 flex-1 items-baseline gap-2"><bdi className="truncate font-semibold text-ink">{shown(names, urdu)}</bdi><bdi className="truncate text-[0.8125rem] font-normal text-muted">{alsoCalled(names, urdu)}</bdi></span>
    {uses ? <span className="amount text-[0.8125rem] font-normal text-muted">{uses}</span> : null}
    {on === undefined ? <Plus aria-hidden="true" className="text-muted" /> : <Mark on={on} />}
  </button>;
}

/** Search in either language, pick, or add: a well-known city with one press, any other with one or two names. */
function PickCityPanel({ cities, chosen, onChoose, onAdd, ...tools }: OverlayProps & PickCityProps) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [adding, setAdding] = useState<Names | null>(null);
  const saving = useSave();
  const { busy, errorOf, save, clear } = saving;
  const words = fold(text);
  const own = cities.filter((city) => namesMatch(city.names, words));
  const ideas = onAdd && (words || cities.length < IDEAS) ? cityIdeas.filter((idea) => namesMatch(idea, words) && !cities.some((city) => sameNames(city.names, idea))).slice(0, IDEAS) : [];
  const typed = toNames(text);
  const isNew = words !== '' && ![...cities.map((city) => city.names), ...ideas].some((names) => sameNames(names, typed));
  const add = (names: Names) => save(async () => { await onAdd!(tidy(names)); tools.close(); });

  if (adding && onAdd) return <Modal {...tools} title={t('Add city')}><div className="space-y-4" onInput={clear}>
    <NameFields label="City name" value={adding} onChange={setAdding} error={errorOf('name')} onLeave={() => setAdding(completeCity(adding))} autoFocus />
    <SaveError form={saving} boxes={['name']} />
    <div className="flex gap-2.5"><button type="button" className="btn btn-outline" disabled={busy} onClick={() => { clear(); setAdding(null); }}>{t('Back')}</button>
      <SaveButton form={saving} type="button" className="btn btn-primary flex-1" onClick={() => add(adding)}>{t('Add city')}</SaveButton></div>
  </div></Modal>;
  return <Modal {...tools} title={t('Choose city')}>
    <div className="space-y-3" onInput={clear}>
      <TextField type="search" icon={Search} aria-label={t('Find a city')} placeholder={t('Find a city or type a new one')} value={text} onText={setText} autoFocus={cities.length > 5 || !cities.length} />
      {own.length > 0 && <div>{own.map((city) => <CityRow key={city.id} names={city.names} uses={city.uses} on={city.id === chosen} disabled={busy} onClick={() => { onChoose(city.id); tools.close(); }} />)}</div>}
      {ideas.length > 0 && <div>
        {cities.length > 0 && <p className="pt-1 text-[0.8125rem] font-semibold text-body">{t('Add another city')}</p>}
        {ideas.map((idea) => <CityRow key={idea.en} names={idea} disabled={busy} onClick={() => add(idea)} />)}
      </div>}
      <SaveError form={saving} />
      {onAdd && isNew && <button type="button" className="btn btn-outline w-full" onClick={() => setAdding(completeCity(typed))}><Plus aria-hidden="true" />{t('Add city')}: <bdi>{text.trim()}</bdi></button>}
      {!own.length && !ideas.length && !(onAdd && isNew) && <p className="py-4 text-center text-sm text-muted">{t(words ? 'Nothing found' : 'Type the name of the city.')}</p>}
    </div>
  </Modal>;
}
const PickCity = withOverlay(PickCityPanel) as (props: PickCityProps & { component: OverlayTrigger }) => React.ReactNode;

/** The box that shows the chosen city and opens the list. */
function CityBox({ names, error, ...list }: PickCityProps & { names: Names; error?: string }) {
  const { t, urdu } = useLanguage();
  return <PickCity {...list} component={({ open }) => <ChooseBox label={t('City')} required error={error} text={shown(names, urdu)} placeholder={t('Choose the city')} onClick={open} />} />;
}

/** The city of a person, workshop or warehouse; the value is its id. Hidden ones stay out of the list unless already chosen. */
export default function CityField({ value, onChange, error }: { value: string; onChange: (id: string) => void; error?: string }) {
  const { cities, can, repo } = useWorkspace();
  const listed = cities.filter((city) => !city.hidden || city.id === value);
  return <CityBox cities={listed.map((city) => ({ id: city.id, names: city.names, uses: city.workshops + city.people }))} chosen={value} onChoose={onChange} error={error}
    names={cities.find((city) => city.id === value)?.names ?? noNames} onAdd={can('AddCities') ? async (names) => onChange(await repo.addCity(names, cities)) : undefined} />;
}

/** The first city of a new business, before there is a list to save it in; the value is its names. */
export function FirstCityField({ value, onChange, error }: { value: Names; onChange: (names: Names) => void; error?: string }) {
  return <CityBox cities={[]} chosen="" onChoose={() => {}} names={value} error={error} onAdd={async (names) => onChange(names)} />;
}
