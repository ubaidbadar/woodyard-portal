import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { isAll, usualDays, type Days } from '../../data/days';
import { safeFileName, today, whatsappOf } from '../../data/format';
import type { LedgerLine, Person } from '../../data/model';
import { ledgerReport } from '../../data/print';
import { toLedger } from '../../data/read';
import { personIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { DaysField } from '../shared/days_sheet';
import Page from '../shared/page';
import { QueryState } from '../shared/parts';
import PrintPage from '../shared/print_page';
import { Ticks } from '../shared/share_parts';
import PartnerStatement from './partner_statement';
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
  if (person.type === 'Partner') return <PartnerStatement person={person} />;
  return <Options person={person} back={`/${at}/${person.id}`} lines={toLedger(person, lines.data)} />;
}

function Options({ person, back, lines }: { person: Person; back: string; lines: LedgerLine[] }) {
  const { t } = useLanguage();
  const [days, setDays] = useState<Days>(usualDays(today()).All);
  const [show, setShow] = useState({ balance: true, details: false });
  return <PrintPage title={t('Account statement')} subtitle={person.name} back={back} whatsapp={whatsappOf(person)} fileName={`${safeFileName(person.names.en || person.name)}-ledger`}
    build={(words) => ledgerReport(personIn(person, words !== null), lines, isAll(days) ? null : [days.from, days.to], show, words)}>
    <DaysField all label={t('Period')} days={days} onPick={setDays} />
    <Ticks always={['Dates and amounts']} onToggle={(key) => setShow({ ...show, [key]: !show[key as keyof typeof show] })} ticks={[
      { key: 'balance', label: 'Balance after each line', hint: 'A running balance column', on: show.balance },
      { key: 'details', label: 'Notes on each line', hint: 'What each line was for, such as who collected', on: show.details },
    ]} />
  </PrintPage>;
}
