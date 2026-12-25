import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Plus, Search, Users } from 'lucide-react';
import { plural } from '../../data/format';
import { balanceFilters, citiesOf, matchPeople, peopleBalances, peopleSorts, peopleView, workshopSorts, workshopView, type BalanceFilter, type PeopleBalance, type PeopleSort, type WorkshopSort } from '../../data/lists';
import { typeLabel, typePlural, type Person, type PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { flip } from '../../utils/flip';
import { Group, TextField } from '../shared/fields';
import Filters, { ActiveFilters, FilterButton } from '../shared/filters';
import Page from '../shared/page';
import { Empty, Face, Panel, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { useWorkspace } from '../workspace/workspace';
import { standingOf } from './standing';

/** One line of a list of people: the name, what they are, and where they stand. */
export function PersonRow({ person: p, open, replace, onClick }: { person: Person; open?: boolean; replace?: boolean; onClick?: () => void }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const standing = standingOf(p, can);
  const workshop = p.type === 'Workshop';
  return <Link to={`/${workshop ? 'workshops' : 'people'}/${p.id}`} replace={replace} onClick={onClick} className="row" aria-current={open || undefined}>
    <Face name={p.name} photo={p.photo} type={p.type} />
    <RowText title={p.name} detail={workshop ? p.city : [t(typeLabel[p.type]), p.city].filter(Boolean).join(' · ')} />
    {standing && <span className="text-end"><span className={`amount block text-sm ${standing.tone ?? 'text-ink'}`}>{standing.value}</span><span className="sub text-xs">{t(standing.label)}</span></span>}
  </Link>;
}

/** Workshops, or everyone else, with search, quick filters and more of them in a sheet. */
export default function Directory({ workshops }: { workshops: boolean }) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { people, can } = useWorkspace();
  const [text, setText] = useState('');
  const [type, setType] = useState<PersonType | 'All'>('All');
  const [balance, setBalance] = useState<BalanceFilter>('All');
  const [cities, setCities] = useState<string[]>([]);
  const [sort, setSort] = useState<WorkshopSort>('Name');
  const [owes, setOwes] = useState<PeopleBalance>('Any');
  const [order, setOrder] = useState<PeopleSort>('Name');

  const base = workshops ? '/workshops' : '/people';
  const all = people.filter((p) => (p.type === 'Workshop') === workshops);
  const types = [...new Set(all.map((p) => p.type))];
  const matched = matchPeople(all, text).filter((p) => workshops || type === 'All' || p.type === type || p.extraTypes.includes(type));
  const shown = workshops ? workshopView(matched, balance, cities, sort) : peopleView(matched, owes, cities, order);
  const filtered = text !== '' || balance !== 'All' || cities.length > 0 || type !== 'All' || owes !== 'Any';
  const allCities = citiesOf(all);
  const addLabel = t(workshops ? 'Add workshop' : 'Add person');
  const clear = () => { setText(''); setType('All'); setBalance('All'); setCities([]); setSort('Name'); setOwes('Any'); setOrder('Name'); };

  // Coming back from another page, the chosen one may be far down the list.
  const rows = useRef<HTMLDivElement>(null);
  useEffect(() => { rows.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' }); }, []);

  const flipCity = (city: string) => setCities(flip(cities, city));
  const seesMoney = can('SeeAdvance') || can('SeeBuyerBalances');
  const active = [...allCities.filter((city) => cities.includes(city.id)).map(({ id, name }) => ({ label: name, remove: () => flipCity(id) })), ...(owes === 'Any' ? [] : [{ label: t(owes), remove: () => setOwes('Any') }]),
    ...(sort === 'Name' ? [] : [{ label: t(sort), remove: () => setSort('Name') }]), ...(order === 'Name' ? [] : [{ label: t(order), remove: () => setOrder('Name') }])];
  const noun = t(workshops ? plural(shown.length, 'workshop') : plural(shown.length, 'person', 'people'));

  return <Page title={t(workshops ? 'Workshops' : 'People')} back="/more" actions={can('EditPeople') && <Link to={`${base}/new`} className="btn btn-icon head-icon" aria-label={addLabel} title={addLabel}><Plus aria-hidden="true" /></Link>}>
    <div className="flex gap-2">
      <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Name, phone or city')} value={text} onText={setText} />
      {(allCities.length > 1 || (workshops ? can('SeeAdvance') : seesMoney)) && <Filters show={`${t('Show')} ${shown.length} ${noun}`} onClear={clear} component={({ open: show }) => <FilterButton count={active.length} onClick={show} />}>
        {allCities.length > 1 && <Group label={t('City')}><Chips label={t('City')} options={allCities.map((city) => [city.id, `${city.name} ${city.count}`] as const)} value={cities} onChange={flipCity} /></Group>}
        {workshops ? can('SeeAdvance') && <Group label={t('Sort by')}><Chips label={t('Sort by')} options={workshopSorts.map((s) => [s, t(s)] as const)} value={sort} onChange={setSort} /></Group> : seesMoney && <>
          <Group label={t('Balance')}><Chips label={t('Balance')} options={peopleBalances.map((f) => [f, t(f)] as const)} value={owes} onChange={setOwes} /></Group>
          <Group label={t('Sort by')}><Chips label={t('Sort by')} options={peopleSorts.map((s) => [s, t(s)] as const)} value={order} onChange={setOrder} /></Group>
        </>}
      </Filters>}
    </div>
    {workshops ? can('SeeAdvance') && all.length > 1 && <Chips label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} />
      : types.length > 1 && <Chips label={t('Type')} options={[['All', `${t('All')} ${all.length}`] as const, ...types.map((k) => [k, `${t(typePlural[k])} ${all.filter((p) => p.type === k || p.extraTypes.includes(k)).length}`] as const)]} value={type} onChange={setType} />}
    <ActiveFilters filters={active} onClear={clear} />
    {shown.length > 0 ? <Panel className="py-1.5!"><div ref={rows}>{shown.map((p) => <PersonRow key={p.id} person={p} replace={open.startsWith(`${base}/`)} open={open === `${base}/${p.id}`} />)}</div></Panel>
      : filtered ? <Empty icon={Users} title={t(workshops ? 'No workshop matches' : 'Nobody matches')} text={t('Try fewer filters or another name.')}><button className="btn btn-outline" onClick={clear}>{t('Clear filters')}</button></Empty>
        : <Empty icon={Users} title={t(workshops ? 'No workshops yet' : 'No people yet')}>{can('EditPeople') && <Link to={`${base}/new`} className="btn btn-primary">{addLabel}</Link>}</Empty>}
  </Page>;
}
