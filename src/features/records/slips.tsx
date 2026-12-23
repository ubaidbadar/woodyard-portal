import { useState } from 'react';
import { Camera, Search } from 'lucide-react';
import { dayMonth, plural } from '../../data/format';
import { slipLabel, type Slip, type SlipKind } from '../../data/model';
import { toEntry, toSlip } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal, toast } from '../../ui';
import { PhotosField, TextField } from '../shared/fields';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Empty, Notice, Panel } from '../shared/parts';
import Photo from '../shared/photo';
import { useRecords, useWorkspace } from '../workspace/workspace';

const kinds = [['All', 'All'], ['StockIn', 'Stock in'], ['Weighbridge', 'Weighbridge slip'], ['Receipt', 'Receipts'], ['Person', 'People'], ['Cnic', 'CNIC']] as const;
type Kind = (typeof kinds)[number][0];

/** Every picture: loose slips, photos on entries, then people. */
export function useSlips(): Slip[] | undefined {
  const { people } = useWorkspace();
  const loose = useRecords('slips', toSlip, { order: 'createdAt', descending: true, count: 200 });
  const entries = useRecords('entries', toEntry, { order: 'createdAt', descending: true, count: 300 });
  if (!loose.data || !entries.data) return undefined;
  const kindOf = (kind: string): SlipKind => (kind === 'Truck' ? 'Weighbridge' : kind === 'StockIn' ? 'StockIn' : 'Receipt');
  return [
    ...[...loose.data, ...entries.data.flatMap((e) => e.photos.map((id) => ({ id, kind: kindOf(e.kind), title: e.title, day: e.day })))].sort((a, b) => (b.day ?? '').localeCompare(a.day ?? '')),
    ...people.flatMap((p): Slip[] => [...(p.photo ? [{ id: p.photo, kind: 'Person' as const, title: p.name, day: null }] : []), ...(p.cnicPhoto ? [{ id: p.cnicPhoto, kind: 'Cnic' as const, title: p.name, day: null }] : [])]),
  ];
}

/** A picture with what it is under it; a press shows it large. */
export function SlipPhoto({ slip: s }: { slip: Slip }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  return <Modal title={s.title} className="max-w-3xl" component={({ open }) => <button type="button" className="block w-full cursor-pointer text-start" onClick={open}>
    <Photo base={base} id={s.id} alt={s.title} className="aspect-square w-full rounded-control bg-surface shadow-card" />
    <span className="mt-1.5 block text-[0.8125rem] font-semibold text-ink">{t(slipLabel[s.kind])}</span><span className="sub truncate"><bdi>{[s.title, s.day && dayMonth(s.day)].filter(Boolean).join(' · ')}</bdi></span>
  </button>}><Photo base={base} id={s.id} alt={s.title} className="max-h-[70dvh] w-full rounded-control object-contain" /></Modal>;
}

export default function Slips() {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const [kind, setKind] = useState<Kind>('All');
  const [text, setText] = useState('');
  const { busy, error, save } = useSave();
  const all = useSlips();
  const used = [...new Set((all ?? []).map((s) => s.kind))] as string[];
  const words = text.trim().toLowerCase();
  const shown = (all ?? []).filter((s) => (kind === 'All' || s.kind === kind) && (!words || s.title.toLowerCase().includes(words) || (s.day !== null && dayMonth(s.day).toLowerCase().includes(words))));
  return <Page title={t('Slips and photos')} subtitle={all && `${all.length} ${t(plural(all.length, 'photo'))}`} back="/" plain>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="w-full tab:max-w-md"><TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Person, truck or date')} value={text} onText={setText} /></div>
      <PhotosField label={t(busy ? 'Saving…' : 'Add photo')} ids={[]} onChange={(ids) => save(async () => { for (const id of ids) await repo.addSlip(id, kind === 'All' || kind === 'Person' || kind === 'Cnic' ? 'Receipt' : kind, text.trim() || 'Photo'); }, () => toast.success(t('Saved')))} />
    </div>
    {error && <Notice tone="bad">{error}</Notice>}
    {used.length > 1 && <Chips label={t('Type')} options={kinds.filter(([key]) => key === 'All' || used.includes(key)).map(([key, label]) => [key, t(label)] as const)} value={kind} onChange={setKind} />}
    {!all ? <Loading shape="photos" /> : shown.length === 0 ? <Panel><Empty icon={Camera} title={t(all.length ? 'Nothing found' : 'No photos')} text={t(all.length ? 'Try fewer filters or another name.' : 'Slips you add to entries show here.')} /></Panel>
      : <ul className="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6">{shown.slice(0, 120).map((s) => <li key={s.id + s.kind} className="min-w-0"><SlipPhoto slip={s} /></li>)}</ul>}
  </Page>;
}
