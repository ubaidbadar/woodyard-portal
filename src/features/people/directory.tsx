import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { FileText, Pencil, Plus, Search, Users } from 'lucide-react';
import { plural, rs } from '../../data/format';
import { balanceFilters, citiesOf, matchPeople, peopleBalances, peopleSorts, peopleView, workshopSorts, workshopView, type BalanceFilter, type PeopleBalance, type PeopleSort, type WorkshopSort } from '../../data/lists';
import { advanceLeft, sum, typeLabel, typePlural, type PersonType } from '../../data/model';
import useBreakpoints from '../../hooks/useBreakpoints';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { Group, TextField } from '../shared/fields';
import Filters, { ActiveFilters, FilterButton } from '../shared/filters';
import Page from '../shared/page';
import { Empty, Face, Panel, RowText } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import { standingOf } from './standing';
import PersonDetail, { personLine } from './person_detail';
import { flip } from '../../utils/flip';

/** Workshops, or everyone else: the list on one side and the chosen person beside it. A phone shows one at a time. */
export default function Directory({ workshops }: { workshops: boolean }) {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { width } = useBreakpoints();
  const narrow = width >= 700 && width < 1100;
  const { people, everyone, can } = useWorkspace();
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
  const chosen = everyone.find((p) => p.id === id);
  const open = chosen ?? (id ? undefined : shown[0]);
  const filtered = text !== '' || balance !== 'All' || cities.length > 0 || type !== 'All' || owes !== 'Any';
  const allCities = citiesOf(all);
  const advance = sum(all, (p) => Math.max(0, advanceLeft(p)));
  const addLabel = t(workshops ? 'Add workshop' : 'Add person');
  const clear = () => { setText(''); setType('All'); setBalance('All'); setCities([]); setSort('Name'); setOwes('Any'); setOrder('Name'); };

  // Coming back from another page, the chosen one may be far down the list.
  const rows = useRef<HTMLDivElement>(null);
  useEffect(() => { rows.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' }); }, []);

  const flipCity = (city: string) => setCities(flip(cities, city));
  const seesMoney = can('SeeAdvance') || can('SeeBuyerBalances');
  const active = [...allCities.filter((city) => cities.includes(city.id)).map(({ id: city, name }) => ({ label: name, remove: () => flipCity(city) })), ...(owes === 'Any' ? [] : [{ label: t(owes), remove: () => setOwes('Any') }]),
    ...(sort === 'Name' ? [] : [{ label: t(sort), remove: () => setSort('Name') }]), ...(order === 'Name' ? [] : [{ label: t(order), remove: () => setOrder('Name') }])];
  const noun = (n: number) => t(workshops ? plural(n, 'workshop') : plural(n, 'person', 'people'));

  const list = <section aria-label={t(workshops ? 'Workshops' : 'People')} className={`min-w-0 tab:rounded-card tab:bg-surface tab:p-4 tab:shadow-card side-list ${id ? 'max-tab:hidden' : ''}`}>
    <div className="space-y-3">
      <div className="flex gap-2">
        <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t(narrow ? 'Search' : 'Name, phone or city')} value={text} onText={setText} />
        {(allCities.length > 1 || (workshops ? can('SeeAdvance') : seesMoney)) && <Filters show={`${t('Show')} ${shown.length} ${noun(shown.length)}`} onClear={clear} component={({ open: show }) => <FilterButton count={active.length} onClick={show} />}>
          {allCities.length > 1 && <Group label={t('City')}><Chips label={t('City')} options={allCities.map((city) => [city.id, `${city.name} ${city.count}`] as const)} value={cities} onChange={flipCity} /></Group>}
          {workshops ? can('SeeAdvance') && <>
            <Group label={t('Balance')}><Chips label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} /></Group>
            <Group label={t('Sort by')}><Chips label={t('Sort by')} options={workshopSorts.map((s) => [s, t(s)] as const)} value={sort} onChange={setSort} /></Group>
          </> : seesMoney && <>
            <Group label={t('Balance')}><Chips label={t('Balance')} options={peopleBalances.map((f) => [f, t(f)] as const)} value={owes} onChange={setOwes} /></Group>
            <Group label={t('Sort by')}><Chips label={t('Sort by')} options={peopleSorts.map((s) => [s, t(s)] as const)} value={order} onChange={setOrder} /></Group>
          </>}
        </Filters>}
      </div>
      {workshops ? can('SeeAdvance') && all.length > 1 && <Chips label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} />
        : types.length > 1 && <Chips label={t('Type')} options={[['All', `${t('All')} ${all.length}`] as const, ...types.map((k) => [k, `${t(typePlural[k])} ${all.filter((p) => p.type === k || p.extraTypes.includes(k)).length}`] as const)]} value={type} onChange={setType} />}
      <ActiveFilters filters={active} onClear={clear} />
      <p className="text-[0.8125rem] text-muted">{shown.length} {noun(shown.length)}</p>
      <div ref={rows} className="side-list-rows max-tab:rounded-card max-tab:bg-surface max-tab:px-4 max-tab:py-1.5 max-tab:shadow-card tab:-mx-3 tab:px-3">
        {shown.map((p) => {
          const standing = standingOf(p, can);
          return <Link key={p.id} to={`${base}/${p.id}`} replace={Boolean(id)} className="row tab:aria-[current=true]:bg-tint max-tab:aria-[current=true]:bg-transparent" aria-current={p === open || undefined}>
            <Face name={p.name} photo={p.photo} className="tab:max-desk:hidden" />
            <RowText title={p.name} detail={workshops ? p.city : [t(typeLabel[p.type]), p.city].filter(Boolean).join(' · ')}>
              {standing && <span className={`hidden text-[0.8125rem] font-bold tab:max-desk:block ${standing.tone ?? 'text-ink'}`}>{t(standing.label)} <span className="amount">{standing.value}</span></span>}</RowText>
            {standing && <span className="text-end tab:max-desk:hidden"><span className={`amount block text-sm ${standing.tone ?? 'text-ink'}`}>{standing.value}</span><span className="sub text-xs">{t(standing.label)}</span></span>}
          </Link>;
        })}
        {!shown.length && (filtered ? <Empty icon={Users} title={t(workshops ? 'No workshop matches' : 'Nobody matches')} text={t('Try fewer filters or another name.')}><button className="btn btn-outline" onClick={clear}>{t('Clear filters')}</button></Empty>
          : <Empty icon={Users} title={t(workshops ? 'No workshops yet' : 'No people yet')}>{can('EditPeople') && <Link to={`${base}/new`} className="btn btn-primary">{addLabel}</Link>}</Empty>)}
      </div>
    </div>
  </section>;

  const title = t(workshops ? 'Workshops' : 'People');
  const subtitle = workshops ? (can('SeeAdvance') ? `${t('Advance left')} ${rs(advance)} · ${all.length} ${t('workshops')}` : `${all.length} ${t('workshops')}`) : t('Buyers, labourers and truck owners');
  const editing = open && can('EditPeople');
  return <Page title={title} subtitle={subtitle} phoneTitle={chosen?.name} phoneSubtitle={chosen && personLine(chosen, t)} back={id ? base : undefined} phoneBack menu={[
    can('EditPeople') && { label: addLabel, icon: Plus, onClick: () => void navigate(`${base}/new`) },
    editing && { label: `${t('Edit')} ${open.name}`, icon: Pencil, onClick: () => void navigate(`${base}/${open.id}/edit`) },
    { label: t('Change history'), icon: FileText, onClick: () => void navigate('/settings/history') },
  ]}>
    <div className="grid items-start gap-4 tab:grid-cols-[15rem_minmax(0,1fr)] desk:grid-cols-[22.5rem_minmax(0,1fr)]">
      {list}
      <div className={`min-w-0 ${id ? '' : 'max-tab:hidden'}`}>{id && !chosen ? <Panel><Empty icon={Users} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to={base} className="btn btn-outline">{t('Show all')}</Link></Empty></Panel> : open && <PersonDetail key={open.id} person={open} />}</div>
    </div>
  </Page>;
}
