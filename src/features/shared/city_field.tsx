import { useState } from 'react';
import { alsoCalled, cityIdeas, completeCity, fold, namesMatch, noNames, sameNames, shown, tidy, toNames, type Names } from '../../data/names';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import { useWorkspace } from '../workspace/workspace';
import { SaveButton, SaveError } from './basics';
import ChooseBox from './choose_box';
import { Mark } from './pick_people';
import SearchField from './search_field';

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
    {on && <Mark on />}
  </button>;
}

/** Search in either language, then one press: on a city of the business, on a well-known one, or on "Add" when it is in neither. */
function PickCityPanel({ cities, chosen, onChoose, onAdd, ...tools }: OverlayProps & PickCityProps) {
  const { t, urdu } = useLanguage();
  const [text, setText] = useState('');
  const saving = useSave();
  const { busy, save, clear } = saving;
  const words = fold(text);
  const own = cities.filter((city) => namesMatch(city.names, words));
  const ideas = onAdd && (words || cities.length < IDEAS) ? cityIdeas.filter((idea) => namesMatch(idea, words) && !cities.some((city) => sameNames(city.names, idea))).slice(0, IDEAS) : [];
  const typed = toNames(text);
  const isNew = onAdd && words.length > 1 && ![...cities.map((city) => city.names), ...ideas].some((names) => sameNames(names, typed));
  const add = (names: Names) => save(async () => { await onAdd!(tidy(names)); tools.close(); });
  const none = !own.length && !ideas.length;
  const quoted = `\u201c${text.trim()}\u201d`;
  const label = urdu ? `${quoted} ${t('Add')}` : `${t('Add')} ${quoted}`;

  return <Modal {...tools} title={t('Choose city')}>
    <div className="space-y-3" onInput={clear}>
      <SearchField label={t('Find a city')} placeholder={t('Find a city or type a new one')} value={text} onText={setText} autoFocus={cities.length > 5 || !cities.length} />
      {own.length > 0 && <div>{own.map((city) => <CityRow key={city.id} names={city.names} uses={city.uses} on={city.id === chosen} disabled={busy} onClick={() => { onChoose(city.id); tools.close(); }} />)}</div>}
      {ideas.length > 0 && <div>
        {cities.length > 0 && <p className="pt-1 text-[0.8125rem] font-semibold text-body">{t('Add another city')}</p>}
        {ideas.map((idea) => <CityRow key={idea.en} names={idea} disabled={busy} onClick={() => add(idea)} />)}
      </div>}
      <SaveError form={saving} />
      {isNew ? none ? <>
        <p className="text-sm text-muted">{t('Not in the list yet.')}</p>
        <SaveButton form={saving} type="button" className="btn btn-primary btn-large w-full" onClick={() => add(completeCity(typed))}>{label}</SaveButton>
      </> : <p className="text-[0.8125rem] text-muted">{t('Not your city?')}{' '}
        {/* What was typed may be half of a name in the list, so adding it stays small until nothing matches. */}
        <button type="button" className="min-h-10 cursor-pointer font-semibold text-accent" disabled={busy} onClick={() => add(completeCity(typed))}>{label}</button>
      </p> : none && <p className="py-4 text-center text-sm text-muted">{t(words ? 'Nothing found' : 'Type the name of the city.')}</p>}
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
