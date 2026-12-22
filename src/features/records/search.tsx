import { Link, useSearchParams } from 'react-router';
import { Search as SearchIcon } from 'lucide-react';
import { matchPeople } from '../../data/lists';
import { typeLabel } from '../../data/model';
import { toEntry } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Panel } from '../shared/parts';
import Photo from '../shared/photo';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { EntryTable } from './entry_parts';
import { useSlips } from './slips';

/** People, the last 300 entries and photos at once; amounts can be typed too. */
export default function SearchPage() {
  const { t } = useLanguage();
  const { people, base } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const text = params.get('q') ?? '';
  const words = text.trim().toLowerCase();
  const recent = useRecords(words ? 'entries' : null, toEntry, { order: 'createdAt', descending: true, count: 300 });
  const slips = useSlips();
  const amount = words.replace(/[,\s]|rs/g, '');
  const found = words ? matchPeople(people, words) : [];
  const entries = words ? (recent.data ?? []).filter((e) => (e.title + ' ' + e.detail).toLowerCase().includes(words) || (/^\d{2,}$/.test(amount) && String(Math.abs(e.amount)).includes(amount))) : [];
  const photos = words ? (slips ?? []).filter((s) => s.title.toLowerCase().includes(words)) : [];
  return <Page title={t('Search')} back>
    <TextField type="search" aria-label={t('Search')} placeholder={t('Name, truck, amount')} value={text} onText={(q) => setParams(q ? { q } : {}, { replace: true })} autoFocus />
    {found.length > 0 && <Panel title={t('People')}>{found.slice(0, 12).map((p) => <Link key={p.id} className="row" to={`/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`}><Face name={p.name} photo={p.photo} /><span><span className="block font-bold text-ink">{p.name}</span><span className="sub">{t(typeLabel[p.type])} · {p.city}</span></span></Link>)}</Panel>}
    {entries.length > 0 && <Panel title={t('Entries')}><EntryTable entries={entries.slice(0, 30)} /></Panel>}
    {photos.length > 0 && <Panel title={t('Photos')}><div className="grid grid-cols-4 gap-2 tab:grid-cols-8">{photos.slice(0, 16).map((s) => <Photo key={s.id} base={base} id={s.id} alt={s.title} className="aspect-square w-full rounded-control" />)}</div></Panel>}
    {!found.length && !entries.length && !photos.length && !recent.loading && <Panel><Empty icon={SearchIcon} title={t(words ? 'Nothing found' : 'Search')} text={t('Try a name, a truck number or an amount.')} /></Panel>}
  </Page>;
}
