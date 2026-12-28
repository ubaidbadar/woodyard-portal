import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { plural, rs } from '../../data/format';
import { balanceFilters, citiesOf, matchPeople, workshopSorts, workshopView, type BalanceFilter, type WorkshopSort } from '../../data/lists';
import type { Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips, DropdownMenu, type DropdownMenuItem } from '../../ui';
import { flip } from '../../utils/flip';
import { ActiveFilters } from '../shared/filters';
import IconButton from '../shared/icon_button';
import { Metric, type Tone } from '../shared/parts';
import { choices } from '../shared/pick_menu';
import { isWorkshop, usePeople, useWorkspace } from '../workspace/workspace';
import PeopleList from './people_list';

/** What is with them and what you owe them, of the ones on the list. */
function Totals({ people }: { people: Person[] }) {
  const { t } = useLanguage();
  const total = (label: string, list: Person[], tone: Tone) =>
    <Metric label={t(label)} value={rs(list.reduce((sum, p) => sum + Math.abs(p.balance), 0))} tone={list.length ? tone : undefined} note={`${list.length} ${t(plural(list.length, 'workshop'))}`} />;
  return <div className="grid grid-cols-2 gap-2.5">
    {total('Advance left', people.filter((p) => p.balance > 0), 'text-accent')}
    {total('You owe', people.filter((p) => p.balance < 0), 'bad')}
  </div>;
}

interface SortMenuProps { towns: ReturnType<typeof citiesOf>; cities: string[]; onCity: (id: string) => void; sort: WorkshopSort; onSort: (sort: WorkshopSort) => void }

/** The order of the list, and its cities when there are more than one. Dark green while the list is not simply by name. */
function SortMenu({ towns, cities, onCity, sort, onSort }: SortMenuProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const sorts = can('SeeAdvance') ? choices(workshopSorts.map((s) => [s, t(s)] as const), sort, onSort) : [];
  const places = towns.length > 1 ? towns.map(({ id, name, count }) => ({ label: `${name} ${count}`, chosen: cities.includes(id), stays: true, onClick: () => onCity(id) })) : [];
  const items = [...headed(t('Sort by'), sorts), ...headed(t('City'), places)];
  return items.length > 0 && <DropdownMenu label={t('Sort by')} items={items}
    trigger={(props) => <IconButton icon={ArrowDownUp} label={t('Sort by')} className={sort !== 'Name' || cities.length ? 'bg-banner text-on-accent!' : ''} {...props} />} />;
}
const headed = (heading: string, items: DropdownMenuItem[]) => items.map((item, i) => (i ? item : { ...item, heading }));

export default function Workshops() {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const all = usePeople(isWorkshop);
  const [text, setText] = useState('');
  const [balance, setBalance] = useState<BalanceFilter>('All');
  const [cities, setCities] = useState<string[]>([]);
  const [sort, setSort] = useState<WorkshopSort>('Name');

  const towns = citiesOf(all);
  const flipCity = (id: string) => setCities((now) => flip(now, id));
  // Right after the towns are made: a list that is still worked on further down ties the whole page to it.
  const picked = towns.filter((city) => cities.includes(city.id)).map(({ id, name }) => ({ label: name, remove: () => flipCity(id) }));
  const shown = workshopView(matchPeople(all, text), balance, cities, sort);
  // Its city says something only when there is another one.
  const mixed = towns.length > 1;
  const several = all.length > 1;
  const clear = () => { setText(''); setBalance('All'); setCities([]); };

  return <PeopleList title={t('Workshops')} base="/workshops" add={t('Add workshop')} search={{ text, onText: setText }} people={shown} about={[text, balance, sort, ...cities].join()}
    detail={(p) => (mixed ? p.city : '')} none={t('No workshops yet')} hidden={(text !== '' || balance !== 'All' || cities.length > 0) && { title: t('No workshop matches'), clear }}
    tool={several && <SortMenu towns={towns} cities={cities} onCity={flipCity} sort={sort} onSort={setSort} />}>
    {several && can('SeeAdvance') && <>
      <Chips line label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} />
      <Totals people={shown} />
    </>}
    <ActiveFilters filters={picked} onClear={() => setCities([])} />
  </PeopleList>;
}
