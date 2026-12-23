import { useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Download, FileText } from 'lucide-react';
import { db } from '../../config/firestore';
import { int, munn, safeFileName, today } from '../../data/format';
import { statusLabel } from '../../data/model';
import { toChange, toEntry } from '../../data/read';
import { download, workbook } from '../../data/xlsx';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { Empty, Notice, Panel, QueryState } from '../shared/parts';
import { SyncState } from '../workspace/shell';
import { useEntryWords, useRecords, useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

const round = (value: number) => Math.round(value * 100) / 100;

export function Backup() {
  const { t } = useLanguage();
  const { base, business, everyone, warehouses } = useWorkspace();
  const words = useEntryWords();
  const { busy, error, save } = useSave();
  const make = () => save(async () => {
    const found = await getDocs(query(collection(db, `${base}/entries`), orderBy('day')));
    const names = new Map(warehouses.map((w) => [w.id, w.name]));
    const per = business.kgPerMunn;
    download(workbook([
      { name: 'Entries', rows: [['Date', 'Time', 'Type', 'Title', 'Detail', 'Warehouse', 'Munn', 'Kg', 'Amount (Rs)', 'Status', 'By'], ...found.docs.map((d) => words(toEntry({ ...d.data(), id: d.id }))).map((e) =>
        [e.day, e.time, e.kind, e.title, e.detail, names.get(e.warehouseId ?? '') ?? '', round(e.weightKg / per), round(e.weightKg), e.amount, statusLabel[e.status], e.by])] },
      { name: 'People', rows: [['Name', 'Name (Urdu)', 'Type', 'City', 'City (Urdu)', 'Phone', 'Balance (Rs)', 'Advance given', 'Advance used', 'Wages earned', 'Wages paid', 'Sold', 'Received'],
        ...everyone.map((p) => [p.names.en, p.names.ur, p.type, p.cityNames.en, p.cityNames.ur, p.phone, p.balance, p.advanceGiven, p.advanceUsed, p.wagesEarned, p.wagesSettled, p.sold, p.received])] },
      { name: 'Warehouses', rows: [['Warehouse', 'City', 'City (Urdu)', 'Stock (munn)', 'Stock (kg)', 'Average cost per munn (Rs)'], ...warehouses.map((w) => [w.name, w.cityNames.en, w.cityNames.ur, round(w.stockKg / per), round(w.stockKg), w.avgCostPerMunn])] },
    ]), `${safeFileName(business.name)}-${today()}.xlsx`);
  });
  return <SettingsFrame title={t('Backup')}>
    <section className="banner"><p className="text-lg font-extrabold">{t('Every entry is saved online by itself')}</p>
      <dl className="mt-4 grid grid-cols-3 gap-4">{[['Entries', int(business.entryCount)], ['Photos', int(business.photoCount)], ['Stock (munn)', munn(warehouses.reduce((n, w) => n + w.stockKg, 0))]].map(([label, value]) => <div key={label}><dt className="text-sm">{t(label!)}</dt><dd className="amount text-start text-xl">{value}</dd></div>)}</dl></section>
    <Panel title={t('Your data')} action={<SyncState />}>
      <p className="mb-4 text-sm">{t('One Excel file with all entries, people and stock.')}</p>
      {error && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary" disabled={busy} aria-busy={busy} onClick={make}><Download aria-hidden="true" />{t('Download Excel')}</button>
    </Panel>
  </SettingsFrame>;
}

export function History() {
  const { t } = useLanguage();
  const [kind, setKind] = useState<'All' | 'Edited' | 'Cancelled'>('All');
  const changes = useRecords('changes', toChange, { order: 'createdAt', descending: true, count: 100 });
  return <SettingsFrame title={t('Change history')} subtitle={t('Every edit and cancel')}>
    {new Set(changes.data?.map((c) => c.kind)).size > 1 && <Chips label={t('Type')} options={(['All', 'Edited', 'Cancelled'] as const).map((k) => [k, t(k)] as const)} value={kind} onChange={setKind} />}
    <Panel><QueryState query={changes}>{(all) => {
      const list = all.filter((c) => kind === 'All' || c.kind === kind);
      return list.length ? <>{list.map((c) => <div key={c.id} className="row"><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{c.what}</span><span className="sub">{c.who} · {c.when}</span>
        {c.from && c.to && <span className="mt-1 block text-sm"><s className="text-muted">{c.from}</s> → <b className="text-ink">{c.to}</b></span>}{c.reason && <span className="mt-1 block text-sm">{c.reason}</span>}</span>
        <span className={`text-[0.8125rem] font-bold ${c.kind === 'Edited' ? 'text-accent' : 'bad'}`}>{t(c.kind)}</span></div>)}</> : <Empty icon={FileText} title={t('Nothing here')} text={t('Edits and cancelled entries show here.')} />;
    }}</QueryState></Panel>
  </SettingsFrame>;
}
