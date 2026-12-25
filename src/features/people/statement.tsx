import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { safeFileName, today, whatsappOf } from '../../data/format';
import type { LedgerLine, Person } from '../../data/model';
import { ledgerReport } from '../../data/print';
import { toLedger } from '../../data/read';
import { periodRange, type Period } from '../../data/reports';
import { personIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Group } from '../shared/fields';
import Page from '../shared/page';
import { QueryState } from '../shared/parts';
import PrintPage from '../shared/print_page';
import { monthStart, PeriodPicker, Ticks } from '../shared/share_parts';
import { useRecords, useWorkspace } from '../workspace/workspace';

/** One person's ledger on paper, to print or to share as a PDF. */
export default function Statement({ workshops = false }: { workshops?: boolean }) {
  const { id } = useParams();
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const at = workshops ? 'workshops' : 'people';
  const person = byId.get(id ?? '');
  const lines = useRecords(person ? `${at}/${person.id}/lines` : null, (d) => d, { order: 'createdAt', descending: true, count: 300 });
  if (!person || !can(person.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance')) return <Navigate to={`/${at}`} replace />;
  if (!lines.data) return <Page title={t('Account statement')} subtitle={person.name} back={`/${at}/${person.id}`}><QueryState query={lines} shape="table">{() => null}</QueryState></Page>;
  return <Options person={person} back={`/${at}/${person.id}`} lines={toLedger(person, lines.data)} />;
}

function Options({ person, back, lines }: { person: Person; back: string; lines: LedgerLine[] }) {
  const { t } = useLanguage();
  const [range, setRange] = useState<{ period: Period; from: string; to: string }>({ period: 'All', from: monthStart(), to: today() });
  const [show, setShow] = useState({ balance: true, details: false });
  return <PrintPage title={t('Account statement')} subtitle={person.name} back={back} whatsapp={whatsappOf(person)} fileName={`${safeFileName(person.names.en || person.name)}-ledger`}
    build={(words) => ledgerReport(personIn(person, words !== null), lines, periodRange(range.period, today(), range.from, range.to), show, words)}>
    <Group label={t('Period')}><PeriodPicker options={['All', 'This month', 'Last month']} {...range} onChange={(period, from, to) => setRange({ period, from, to })} /></Group>
    <Ticks always={['Dates and amounts']} onToggle={(key) => setShow({ ...show, [key]: !show[key as keyof typeof show] })} ticks={[
      { key: 'balance', label: 'Balance after each line', hint: 'A running balance column', on: show.balance },
      { key: 'details', label: 'Notes on each line', hint: 'What each line was for, such as who collected', on: show.details },
    ]} />
  </PrintPage>;
}
