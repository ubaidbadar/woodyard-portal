import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Download } from 'lucide-react';
import { db } from '../../config/firestore';
import { int, munn, safeFileName, today } from '../../data/format';
import { statusLabel } from '../../data/model';
import { toEntry } from '../../data/read';
import { download, workbook } from '../../data/xlsx';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { Panel, SaveButton, SaveError } from '../shared/parts';
import SyncState from '../workspace/sync_state';
import { useEntryWords, useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

const round = (value: number) => Math.round(value * 100) / 100;

export function Backup() {
  const { t } = useLanguage();
  const { base, business, everyone, warehouses } = useWorkspace();
  const words = useEntryWords();
  const saving = useSave();
  const { save } = saving;
  const make = () => save(async () => {
    const found = await getDocs(query(collection(db, `${base}/entries`), orderBy('day')));
    const names = new Map(warehouses.map((w) => [w.id, w.name]));
    const per = business.kgPerMunn;
    download(workbook([
      { name: 'Entries', rows: [['Date', 'Time', 'Type', 'Title', 'Detail', 'Warehouse', 'Munn', 'Kg', 'Amount (Rs)', 'Status', 'By'], ...found.docs.map((d) => words(toEntry({ ...d.data(), id: d.id }))).map((e) =>
        [e.day, e.time, e.kind, e.title, e.detail, names.get(e.warehouseId ?? '') ?? '', round(e.weightKg / per), round(e.weightKg), e.amount, statusLabel[e.status], e.by])] },
      { name: 'People', rows: [['Name', 'Name (Urdu)', 'Type', 'City', 'City (Urdu)', 'Phone', 'Balance (Rs)', 'Advance given', 'Advance used', 'Wages earned', 'Wages paid', 'Sold', 'Received'],
        ...everyone.map((p) => [p.names.en, p.names.ur, p.type, p.cityNames.en, p.cityNames.ur, p.phone, p.balance, p.advanceGiven, p.advanceUsed, p.wagesEarned, p.wagesSettled, p.sold, p.received])] },
      { name: 'Warehouses', rows: [['Warehouse', 'City', 'City (Urdu)', 'Stock (munn)', 'Stock (kg)', 'Average cost per munn (Rs)'], ...warehouses.map((w) => [w.name, w.cityNames.en, w.cityNames.ur, round(w.stockKg / per), round(w.stockKg), round(w.avgCostPerMunn)])] },
    ]), `${safeFileName(business.name)}-${today()}.xlsx`);
  });
  return <SettingsFrame title={t('Backup')}>
    <Card className="space-y-3"><p className="text-row font-bold text-ink">{t('Every entry is saved online by itself')}</p>
      <dl className="grid grid-cols-3 gap-2.5">{[['Entries', int(business.entryCount)], ['Photos', int(business.photoCount)], ['Stock (munn)', munn(warehouses.reduce((n, w) => n + w.stockKg, 0))]].map(([label, value]) => <div key={label}><dt className="text-note text-muted">{t(label!)}</dt><dd className="amount text-start text-row text-ink">{value}</dd></div>)}</dl></Card>
    <Panel title={t('Your data')} action={<SyncState />}>
      <p className="mb-3.5 text-sm">{t('One Excel file with all entries, people and stock.')}</p>
      <SaveError form={saving} />
      <SaveButton form={saving} className="btn btn-primary btn-large" onClick={make}><Download aria-hidden="true" />{t('Download Excel')}</SaveButton>
    </Panel>
  </SettingsFrame>;
}
