import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search as SearchIcon } from 'lucide-react';
import { matchEntries, matchPeople } from '../../data/lists';
import { useLanguage } from '../../i18n/language';
import { PersonRow } from '../people/directory';
import { Group } from '../shared/fields';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Empty, Panel } from '../shared/parts';
import { useEntries, useWorkspace } from '../workspace/workspace';
import { EntryRows } from './entry_parts';
import { SlipPhoto, useSlips } from './slips';
import SearchField from '../shared/search_field';

const KEY = 'woodyard-searches';
function readRecent(): string[] { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } }
function saveRecent(words: string[]) { try { localStorage.setItem(KEY, JSON.stringify([...new Set(words)].slice(0, 6))); } catch { /* Only a convenience. */ } }

/** People, entries and photos at once; amounts can be typed too. */
export default function SearchPage() {
  const { t } = useLanguage();
  const { people, mine } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const text = params.get('q') ?? '';
  const words = text.trim().toLowerCase();
  const recent = useEntries({ order: 'day', descending: true }, !words);
  const slips = useSlips();
  const [recentList] = useState(readRecent);
  const remember = () => saveRecent([text.trim(), ...recentList]);
  const found = words ? matchPeople(people, words) : [];
  const entries = matchEntries((recent.data ?? []).filter(mine), words, people);
  const photos = words ? (slips ?? []).filter((s) => s.title.toLowerCase().includes(words)) : [];
  const recentWords = [...new Set(recentList)].slice(0, 6);
  return <Page title={t('Search')} subtitle={words ? `${t('Results for')} "${text.trim()}"` : undefined} back>
    <SearchField placeholder={t('Name, truck, amount')} value={text} onText={(q) => setParams(q ? { q } : {}, { replace: true })} autoFocus />
    {!words && recentWords.length > 0 && <Group label={t('Recent')}><div className="flex flex-wrap gap-2">{recentWords.map((name) => <button key={name} type="button" className="chip" onClick={() => setParams({ q: name }, { replace: true })}>{name}</button>)}</div></Group>}
    {words && recent.loading && !found.length ? <Loading /> : <div className="grid items-start gap-4 *:min-w-0">
      {found.length > 0 && <Panel title={t('People')}>{found.slice(0, 12).map((p) => <PersonRow key={p.id} person={p} mixed onClick={remember} />)}</Panel>}
      {entries.length > 0 && <Panel title={t('Entries')}><EntryRows key={words} entries={entries} dates /></Panel>}
      {photos.length > 0 && <Panel title={t('Photos')}><div className="grid grid-cols-4 gap-2">{photos.slice(0, 16).map((s) => <SlipPhoto key={s.id + s.kind} slip={s} />)}</div></Panel>}
    </div>}
    {!found.length && !entries.length && !photos.length && !(words && recent.loading) && <Empty icon={SearchIcon} title={t(words ? 'Nothing found' : 'Search')} text={t('Try a name, a truck number or an amount.')} />}
  </Page>;
}
