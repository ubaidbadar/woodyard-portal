import { useState } from 'react';
import { plural } from '../../data/format';
import { citiesOf, matchPeople, peopleBalances, peopleSorts, peopleView, type PeopleBalance, type PeopleSort } from '../../data/lists';
import { typePlural, type Person, type PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { flip } from '../../utils/flip';
import { Group } from '../shared/fields';
import Filters, { ActiveFilters, FilterButton } from '../shared/filters';
import { isWorkshop, usePeople, useWorkspace } from '../workspace/workspace';
import PeopleList from './people_list';

const isOther = (p: Person) => !isWorkshop(p);

/** Everyone but the workshops: by what they are, and more filters in a sheet. */
export default function People() {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const [text, setText] = useState('');
  const [type, setType] = useState<PersonType | 'All'>('All');
  const [cities, setCities] = useState<string[]>([]);
  const [owes, setOwes] = useState<PeopleBalance>('Any');
  const [order, setOrder] = useState<PeopleSort>('Name');

  const all = usePeople(isOther);
  const types = [...new Set(all.map((p) => p.type))];
  const shown = peopleView(matchPeople(all, text).filter((p) => type === 'All' || p.type === type || p.extraTypes.includes(type)), owes, cities, order);
  const towns = citiesOf(all);
  const flipCity = (id: string) => setCities(flip(cities, id));
  const clear = () => { setText(''); setType('All'); setCities([]); setOwes('Any'); setOrder('Name'); };
  const seesMoney = can('SeeAdvance') || can('SeeBuyerBalances');
  const active = [...towns.filter((city) => cities.includes(city.id)).map(({ id, name }) => ({ label: name, remove: () => flipCity(id) })), ...(owes === 'Any' ? [] : [{ label: t(owes), remove: () => setOwes('Any') }]),
    ...(order === 'Name' ? [] : [{ label: t(order), remove: () => setOrder('Name') }])];

  return <PeopleList title={t('People')} base="/people" add={t('Add person')} search={{ text, onText: setText }} people={shown} about={[text, type, owes, order, ...cities].join()}
    none={t('No people yet')} hidden={(text !== '' || cities.length > 0 || type !== 'All' || owes !== 'Any') && { title: t('Nobody matches'), clear }}
    tool={(towns.length > 1 || seesMoney) && <Filters show={`${t('Show')} ${shown.length} ${t(plural(shown.length, 'person', 'people'))}`} onClear={clear} component={({ open }) => <FilterButton count={active.length} onClick={open} />}>
      {towns.length > 1 && <Group label={t('City')}><Chips label={t('City')} options={towns.map((city) => [city.id, `${city.name} ${city.count}`] as const)} value={cities} onChange={flipCity} /></Group>}
      {seesMoney && <>
        <Group label={t('Balance')}><Chips label={t('Balance')} options={peopleBalances.map((f) => [f, t(f)] as const)} value={owes} onChange={setOwes} /></Group>
        <Group label={t('Sort by')}><Chips label={t('Sort by')} options={peopleSorts.map((s) => [s, t(s)] as const)} value={order} onChange={setOrder} /></Group>
      </>}
    </Filters>}>
    {types.length > 1 && <Chips line label={t('Type')} options={[['All', `${t('All')} ${all.length}`] as const, ...types.map((k) => [k, `${t(typePlural[k])} ${all.filter((p) => p.type === k || p.extraTypes.includes(k)).length}`] as const)]} value={type} onChange={setType} />}
    <ActiveFilters filters={active} onClear={clear} />
  </PeopleList>;
}
