import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { rs, rupees, today } from '../../data/format';
import { advanceLeft, payMethods, typeLabel, UserError, type PayMethod } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast, Toggle } from '../../ui';
import { DateField, Group, NumberField, PhotosField } from '../shared/fields';
import FormPage from '../shared/form_page';
import { Notice } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { useWorkspace } from '../workspace/workspace';

/** Money in or out with anyone. "Give advance" opens it with the advance switch on. */
export default function Payment() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { people, byId, repo, can } = useWorkspace();
  const giving = params.has('advance');
  const [moneyIn, setMoneyIn] = useState(params.has('in'));
  const [personId, setPerson] = useState(params.get('person') ?? '');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayMethod>('Cash');
  const [isAdvance, setAdvance] = useState(giving);
  const [photos, setPhotos] = useState<string[]>([]);
  const [day, setDay] = useState(today);
  const { busy, error, errorOf, save, clear } = useSave();
  const person = byId.get(personId);
  const side = t(moneyIn ? 'Take from' : 'Give to');
  const onList = person && !people.includes(person) ? [...people, person] : people;

  return <FormPage title={t(giving ? 'Give advance' : 'Payment')} note="Saved with date and time" busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    if (!person) throw new UserError('Choose who it is', 'personId');
    await repo.savePayment({ personId, moneyIn, amount: rupees(amount), method, isAdvance: isAdvance && !moneyIn, photos, day });
    toast.success(`${person.name} · ${rs(rupees(amount))} · ${t('Saved')}`);
    void navigate(`/${person.type === 'Workshop' ? 'workshops' : 'people'}/${person.id}`, { replace: true });
  })}>
    <Chips label={t('Payment')} options={[['in', t('Money in')], ['out', t('Money out')]] as const} value={moneyIn ? 'in' : 'out'} onChange={(way) => setMoneyIn(way === 'in')} />
    <PersonField label={side} title={side} placeholder={t('Choose a person')} people={onList} chosen={personId ? [personId] : []} onChange={([id]) => setPerson(id ?? '')} detail={(p) => `${t(typeLabel[p.type])} · ${p.city}`} error={errorOf('personId')} />
    <NumberField className="h-16 text-2xl font-extrabold" label={`${t('Amount')} (Rs)`} placeholder="0" value={amount} onText={setAmount} error={errorOf('amount')} required />
    <Group label={t('Paid by')}><Chips wrap label={t('Paid by')} options={payMethods.map((m) => [m, t(m)] as const)} value={method} onChange={setMethod} /></Group>
    {!moneyIn && <Toggle label={t('This is advance')} checked={isAdvance} onChange={(event) => setAdvance(event.target.checked)} />}
    {!moneyIn && isAdvance && person && can('SeeAdvance') && <Notice>{t('Advance with them')}: <span className="amount">{rs(advanceLeft(person))} → {rs(advanceLeft(person) + rupees(amount))}</span></Notice>}
    <div className="max-w-52"><DateField label={t('Date')} value={day} onText={setDay} error={errorOf('day')} /></div>
    <PhotosField label={t('Add receipt photo')} ids={photos} onChange={setPhotos} />
  </FormPage>;
}
