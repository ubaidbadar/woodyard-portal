import { useState } from 'react';
import { isAll, usualDays, type Days } from '../../data/days';
import { safeFileName, today, whatsappOf } from '../../data/format';
import type { Person } from '../../data/model';
import { partnerPrint } from '../../data/print';
import { partnerTrucks } from '../../data/truck_money';
import { peopleIn, personIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { DaysField } from '../shared/days_sheet';
import Page from '../shared/page';
import { QueryState } from '../shared/parts';
import PrintPage from '../shared/print_page';
import { Ticks } from '../shared/share_parts';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { useWorkspace } from '../workspace/workspace';

/** A partner's share of each truck on paper, to send on WhatsApp. */
export default function PartnerStatement({ person }: { person: Person }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const query = usePaidTrucks();
  const [days, setDays] = useState<Days>(usualDays(today()).All);
  const [details, setDetails] = useState(true);
  const title = t('Partner statement');
  const back = `/people/${person.id}`;
  if (!query.data) return <Page title={title} subtitle={person.name} back={back}><QueryState query={query} shape="table">{() => null}</QueryState></Page>;
  const rows = partnerTrucks(person, query.data.trucks, query.data.paid);
  return <PrintPage title={title} subtitle={person.name} back={back} whatsapp={whatsappOf(person)} fileName={`${safeFileName(person.names.en || person.name)}-share`}
    build={(words) => partnerPrint(personIn(person, words !== null), rows, isAll(days) ? null : [days.from, days.to], details, peopleIn(byId, words !== null), words)}>
    <DaysField all label={t('Period')} days={days} onPick={setDays} />
    <Ticks always={['His half of each truck']} onToggle={() => setDetails(!details)} ticks={[{ key: 'details', label: 'How it is worked out', hint: 'Rates, costs and profit of each truck, only for his side', on: details }]} />
  </PrintPage>;
}
