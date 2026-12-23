import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Search as SearchIcon } from 'lucide-react';
import { matchPeople } from '../../data/lists';
import { typeLabel } from '../../data/model';
import { toEntry } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { standingOf } from '../people/standing';
import { Group, TextField } from '../shared/fields';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Empty, Face, Panel } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { EntryTable } from './entry_parts';
import { SlipPhoto, useSlips } from './slips';

const KEY = 'woodyard-searches';
function readRecent(): string[] { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } }
function saveRecent(words: string[]) { try { localStorage.setItem(KEY, JSON.stringify([...new Set(words)].slice(0, 6))); } catch { /* Only a convenience. */ } }

/** People, the last 300 entries and photos at once; amounts can be typed too. */
export default function SearchPage() {
  const { t } = useLanguage();
  const { people, can, mine } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const text = params.get('q') ?? '';
  const words = text.trim().toLowerCase();
  const recent = useRecords(words ? 'entries' : null, toEntry, { order: 'createdAt', descending: true, count: 300 });
  const slips = useSlips();
  const [recentList] = useState(readRecent);
  const remember = () => saveRecent([text.trim(), ...recentList]);
  const amount = words.replace(/[,\s]|rs/g, '');
  const found = words ? matchPeople(people, words) : [];
  const entries = words ? (recent.data ?? []).filter(mine).filter((e) => (text.trim().length > 2 && found.some((p) => e.personIds.includes(p.id) || e.pickups.some((x) => x.workshopId === p.id))) || [e.title, e.detail, ...e.pickups.map((x) => x.seller)].join(' ').toLowerCase().includes(words) || (/^\d{2,}$/.test(amount) && String(Math.abs(e.amount)).includes(amount))) : [];
  const photos = words ? (slips ?? []).filter((s) => s.title.toLowerCase().includes(words)) : [];
  const recentWords = [...new Set(recentList)].slice(0, 6);
  return <Page title={t('Search')} subtitle={words ? `${t('Results for')} "${text.trim()}"` : undefined} back plain>
    <TextField type="search" icon={SearchIcon} aria-label={t('Search')} placeholder={t('Name, truck, amount')} value={text} onText={(q) => setParams(q ? { q } : {}, { replace: true })} autoFocus />
    {!words && recentWords.length > 0 && <Group label={t('Recent')}><div className="flex flex-wrap gap-2">{recentWords.map((name) => <button key={name} type="button" className="chip" onClick={() => setParams({ q: name }, { replace: true })}>{name}</button>)}</div></Group>}
    {words && recent.loading && !found.length ? <Loading /> : <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-2">
      {found.length > 0 && <Panel title={t('People')}>{found.slice(0, 12).map((p) => {
        const standing = standingOf(p, can);
        return <Link key={p.id} className="row" to={`/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`} onClick={remember}><Face name={p.name} photo={p.photo} /><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{p.name}</span><span className="sub">{[t(typeLabel[p.type]), p.city].filter(Boolean).join(' · ')}</span></span>
          {standing && <span className="text-end"><span className={`amount block text-sm ${standing.tone ?? 'text-ink'}`}>{standing.value}</span><span className="sub text-xs">{t(standing.label)}</span></span>}</Link>;
      })}</Panel>}
      {entries.length > 0 && <Panel title={t('Entries')}><EntryTable entries={entries.slice(0, 30)} dates /></Panel>}
      {photos.length > 0 && <Panel title={t('Photos')}><div className="grid grid-cols-4 gap-2">{photos.slice(0, 16).map((s) => <SlipPhoto key={s.id + s.kind} slip={s} />)}</div></Panel>}
    </div>}
    {!found.length && !entries.length && !photos.length && !(words && recent.loading) && <Panel><Empty icon={SearchIcon} title={t(words ? 'Nothing found' : 'Search')} text={t('Try a name, a truck number or an amount.')} /></Panel>}
  </Page>;
}
