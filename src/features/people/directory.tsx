import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Plus, Search, SlidersHorizontal, Users } from 'lucide-react';
import { plural, rs } from '../../data/format';
import { balanceFilters, matchPeople, workshopSorts, workshopView, type BalanceFilter, type WorkshopSort } from '../../data/lists';
import { advanceLeft, owedByMe, sum, typeLabel, typePlural, wagesDue, type Person, type PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal } from '../../ui';
import { Group, TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Panel, type Tone } from '../shared/parts';
import { useWorkspace, type Workspace } from '../workspace/workspace';
import PersonDetail from './person_detail';

/** What matters most about someone, in one number: their debt, their advance, or what you owe. */
export function standingOf(p: Person, can: Workspace['can']): { value: string; label: string; tone?: Tone } | null {
  if (!can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance')) return null;
  const owe = owedByMe(p);
  if (owe > 0) return { value: rs(owe), label: 'You owe', tone: 'bad' };
  if (p.type === 'Buyer') return p.balance > 0 ? { value: rs(p.balance), label: 'Owes you', tone: 'good' } : { value: rs(0), label: 'Settled' };
  if (advanceLeft(p) > 0) return { value: rs(advanceLeft(p)), label: 'Advance left' };
  if (p.type === 'Labourer' && wagesDue(p) > 0) return { value: rs(wagesDue(p)), label: 'Wages due', tone: 'bad' };
  return p.balance < 0 ? { value: rs(p.balance), label: 'Owes you', tone: 'good' } : { value: rs(0), label: 'Settled' };
}

/** Workshops, or everyone else: the list on one side and the chosen person beside it. A phone shows one at a time. */
export default function Directory({ workshops }: { workshops: boolean }) {
  const { t } = useLanguage();
  const { id } = useParams();
  const { people, everyone, can } = useWorkspace();
  const [text, setText] = useState('');
  const [type, setType] = useState<PersonType | 'All'>('All');
  const [balance, setBalance] = useState<BalanceFilter>('All');
  const [cities, setCities] = useState<string[]>([]);
  const [sort, setSort] = useState<WorkshopSort>('Name');

  const base = workshops ? '/workshops' : '/people';
  const all = people.filter((p) => (p.type === 'Workshop') === workshops);
  const types = [...new Set(all.map((p) => p.type))];
  const matched = matchPeople(all, text).filter((p) => workshops || type === 'All' || p.type === type || p.extraTypes.includes(type));
  const shown = workshops ? workshopView(matched, balance, cities, sort) : matched;
  const chosen = everyone.find((p) => p.id === id);
  const open = chosen ?? (id ? undefined : shown[0]);
  const filtered = text !== '' || balance !== 'All' || cities.length > 0 || type !== 'All';
  const allCities = [...new Set(all.map((p) => p.city).filter(Boolean))].sort();
  const advance = sum(all, (p) => Math.max(0, advanceLeft(p)));
  const addLabel = t(workshops ? 'Add workshop' : 'Add person');
  const clear = () => { setText(''); setType('All'); setBalance('All'); setCities([]); setSort('Name'); };

  const list = <Panel className={chosen ? 'max-tab:hidden' : ''}>
    <div className="space-y-3">
      <div className="flex gap-2">
        <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Name, phone or city')} value={text} onText={setText} />
        {workshops && <Modal title={t('Filters')} component={({ open: show }) => <button className="btn btn-outline btn-icon relative shrink-0" aria-label={t('Filters')} onClick={show}><SlidersHorizontal aria-hidden="true" />
          {cities.length > 0 && <span className="absolute -end-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-action text-xs text-on-accent">{cities.length}</span>}</button>}
          footer={(close) => <><button className="btn btn-ghost" onClick={() => { setCities([]); setSort('Name'); }}>{t('Clear')}</button><button className="btn btn-primary" onClick={close}>{t('Show')} {shown.length}</button></>}>
          <div className="space-y-5">
            <Group label={t('City')}><Chips label={t('City')} options={allCities.map((city) => [city, city] as const)} value={cities} onChange={(city) => setCities(cities.includes(city) ? cities.filter((c) => c !== city) : [...cities, city])} /></Group>
            <Group label={t('Sort by')}><Chips label={t('Sort by')} options={workshopSorts.map((s) => [s, t(s)] as const)} value={sort} onChange={setSort} /></Group>
          </div>
        </Modal>}
      </div>
      {workshops ? can('SeeAdvance') && <Chips label={t('Balance')} options={balanceFilters.map((f) => [f, t(f)] as const)} value={balance} onChange={setBalance} />
        : <Chips label={t('Type')} options={[['All', `${t('All')} ${all.length}`] as const, ...types.map((k) => [k, `${t(typePlural[k])} ${all.filter((p) => p.type === k || p.extraTypes.includes(k)).length}`] as const)]} value={type} onChange={setType} />}
      <p className="text-[0.8125rem] text-muted">{shown.length} {t(workshops ? (plural(shown.length, 'workshop')) : 'people')}{filtered && <> · <button className="cursor-pointer font-bold text-accent" onClick={clear}>{t('Clear')}</button></>}</p>
      <div className="-mx-3 px-3 desk:max-h-[70dvh] desk:overflow-y-auto">
        {shown.map((p) => {
          const standing = standingOf(p, can);
          return <Link key={p.id} to={`${base}/${p.id}`} className="row tab:aria-[current=true]:bg-tint max-tab:aria-[current=true]:bg-transparent" aria-current={p === open || undefined}>
            <Face name={p.name} photo={p.photo} className="tab:max-desk:hidden" />
            <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{p.name}</span><span className="sub">{workshops ? p.city : [t(typeLabel[p.type]), p.city].filter(Boolean).join(' · ')}</span>
              {standing && <span className={`hidden text-[0.8125rem] font-bold tab:max-desk:block ${standing.tone ?? 'text-ink'}`}>{t(standing.label)} <span className="amount">{standing.value}</span></span>}</span>
            {standing && <span className="text-end tab:max-desk:hidden"><span className={`amount block text-sm ${standing.tone ?? 'text-ink'}`}>{standing.value}</span><span className="sub text-xs">{t(standing.label)}</span></span>}
          </Link>;
        })}
        {!shown.length && (filtered ? <Empty icon={Users} title={t('Nothing found')}><button className="btn btn-outline" onClick={clear}>{t('Clear')}</button></Empty>
          : <Empty icon={Users} title={t(workshops ? 'No workshops yet' : 'No people yet')}>{can('EditPeople') && <Link to={`${base}/new`} className="btn btn-primary">{addLabel}</Link>}</Empty>)}
      </div>
    </div>
  </Panel>;

  const title = t(workshops ? 'Workshops' : 'People');
  const subtitle = workshops ? (can('SeeAdvance') ? `${t('Advance left')} ${rs(advance)} · ${all.length} ${t('workshops')}` : `${all.length} ${t('workshops')}`) : t('Buyers, labourers and truck owners');
  return <Page title={title} phoneTitle={chosen?.name} subtitle={subtitle} back={chosen ? base : undefined} phoneBack
    actions={can('EditPeople') && <Link to={`${base}/new`} className={`btn btn-outline btn-icon shrink-0 ${chosen ? 'max-tab:hidden' : ''}`} aria-label={addLabel} title={addLabel}><Plus aria-hidden="true" /></Link>}>
    <div className="grid items-start gap-4 tab:grid-cols-[15rem_minmax(0,1fr)] desk:grid-cols-[22rem_minmax(0,1fr)]">
      {list}
      <div className={chosen || id ? '' : 'max-tab:hidden'}>{id && !chosen ? <Panel><Empty icon={Users} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to={base} className="btn btn-outline">{t('Show all')}</Link></Empty></Panel> : open && <PersonDetail key={open.id} person={open} />}</div>
    </div>
  </Page>;
}
