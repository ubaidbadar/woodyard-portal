import { useState } from 'react';
import { safeFileName, today } from '../../data/format';
import type { LedgerLine, Person } from '../../data/model';
import { ledgerReport } from '../../data/print';
import { periodRange, type Period } from '../../data/reports';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Group } from '../shared/fields';
import { monthStart, PeriodPicker, PrintButton, Ticks } from '../shared/share_parts';

export default function ShareLedger({ person, lines, component }: { person: Person; lines: LedgerLine[]; component: OverlayTrigger }) {
  const { t } = useLanguage();
  return <Modal title={t('Share ledger PDF')} component={component}><Options person={person} lines={lines} /></Modal>;
}

function Options({ person, lines }: { person: Person; lines: LedgerLine[] }) {
  const { t } = useLanguage();
  const [range, setRange] = useState<{ period: Period; from: string; to: string }>({ period: 'All', from: monthStart(), to: today() });
  const [show, setShow] = useState({ balance: true, details: false });
  return <PrintButton fileName={`${safeFileName(person.name)}-ledger`} build={(words) => ledgerReport(person, lines, periodRange(range.period, today(), range.from, range.to), show, words)}>
    <Group label={t('Period')}><PeriodPicker options={['All', 'This month', 'Last month']} {...range} onChange={(period, from, to) => setRange({ period, from, to })} /></Group>
    <Ticks always={['Dates and amounts']} onToggle={(key) => setShow({ ...show, [key]: !show[key as keyof typeof show] })} ticks={[
      { key: 'balance', label: 'Balance after each line', hint: 'A running balance column', on: show.balance },
      { key: 'details', label: 'Notes on each line', hint: 'What each line was for, such as who collected', on: show.details },
    ]} />
  </PrintButton>;
}
