import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { plural, rs } from '../../data/format';
import { balanceFilters, citiesOf, matchPeople, workshopSorts, workshopView, type BalanceFilter, type WorkshopSort } from '../../data/lists';
import type { Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips, DropdownMenu } from '../../ui';
import { flip } from '../../utils/flip';
import { ActiveFilters } from '../shared/filters';
import IconButton from '../shared/icon_button';
import { Metric } from '../shared/parts';
import { choices } from '../shared/pick_menu';
import { useWorkspace } from '../workspace/workspace';
import PeopleList from './people_list';

/** What is with them and what you owe them, of the ones on the list. */
function Totals({ people }: { people: Person[] }) {
  const { t } = useLanguage();
  const total = (label: string, list: Person[], tone: 'good' | 'bad') =>
    <Metric label={t(label)} value={rs(list.reduce((sum, p) => sum + Math.abs(p.balance), 0))} tone={list.length ? tone : undefined} note={`${list.length} ${t(plural(list.length, 'workshop'))}`} />;
  return <div className="grid grid-cols-2 gap-3">
    {total('Advance left', people.filter((p) => p.balance > 0), 'good')}
    {total('You owe', people.filter((p) => p.balance < 0), 'bad')}
  </div>;
}

export default function Workshops() {
  const { t } = useLanguage();
  const { people, can } = useWorkspace();
  const [text, setText] = useState('');
  const [balance, setBalance] = useState<BalanceFilter>('All');
  const [cities, setCities] = useState<string[]>([]);
  const [sort, setSort] = useState<WorkshopSort>('Name');

  const all = people.filter((p) => p.type === 'Workshop');
  const shown = workshopView(matchPeople(all, text), balance, cities, sort);
  const towns = citiesOf(all);
  // Its city says something only when there is another one.
  const mixed = towns.length > 1;
  const money = can('SeeAdvance');
  const clear = () => { setText(''); setBalance('All'); setCities([]); };
  const flipCity = (id: string) => setCities(flip(cities, id));
  const items = [
    ...(money ? choices(workshopSorts.map((s) => [s, t(s)] as const), sort, setSort).map((item, i) => (i ? item : { ...item, heading: t('Sort by') })) : []),
    ...(mixed ? towns.map((city, i) => ({ label: `${city.name} ${city.count}`, chosen: cities.includes(city.id), stays: true, heading: i ? undefined : t('City'), onClick: () => flipCity(city.id) })) : []),
  ];

  return <PeopleList title={t('Workshops')} base="/workshops" add={t('Add workshop')} search={{ text, onText: setText }} people={shown} about={[text, balance, sort, ...cities].join()}
    row={(p) => ({ detail: mixed ? p.city : '', plain: true })} none={t('No workshops yet')} hidden={(text !== '' || balance !== 'All' || cities.length > 0) && { title: t('No workshop matches'), clear }}
    tool={items.length > 0 && all.length > 1 && <DropdownMenu label={t('Sort by')} items={items}
      trigger={(props) => <IconButton icon={ArrowDownUp} label={t('Sort by')} className={sort !== 'Name' || cities.length ? 'bg-banner text-on-accent!' : ''} {...props} />} />}>
    {money && all.length > 1 && <>
      <Chips label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} />
      <Totals people={shown} />
    </>}
    <ActiveFilters filters={towns.filter((city) => cities.includes(city.id)).map(({ id, name }) => ({ label: name, remove: () => flipCity(id) }))} onClear={() => setCities([])} />
  </PeopleList>;
}
