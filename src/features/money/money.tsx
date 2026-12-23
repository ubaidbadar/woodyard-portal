import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { rs, rsMinus, rupees, today } from '../../data/format';
import { advanceLeft, payMethods, typeLabel, type PayMethod } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, SegmentedControl, toast, Toggle } from '../../ui';
import { DateField, Group, NumberField, PhotosField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Notice, Panel } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { moneyFor, useWorkspace } from '../workspace/workspace';

/** Money taken from or given to anyone. "Give advance" opens it with the advance switch on. */
export default function Money({ direction }: { direction: 'in' | 'out' }) {
  const { t } = useLanguage();
  const leave = useLeave();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const workspace = useWorkspace();
  const { people, byId, repo, business, can } = workspace;
  const moneyIn = direction === 'in';
  const [personId, setPerson] = useState(params.get('person') ?? '');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayMethod>('Cash');
  const [advanceOn, setAdvance] = useState(params.has('advance'));
  const [photos, setPhotos] = useState<string[]>([]);
  const [day, setDay] = useState(today);
  const person = byId.get(personId);
  const isAdvance = !moneyIn && advanceOn;
  const paid = rupees(amount);
  const form = useSave({ personId: !person && 'Choose who it is', amount: paid <= 0 && (moneyIn ? 'Type how much you are taking.' : 'Type how much you are giving.') });
  const { save, errorOf } = form;
  const side = t(moneyIn ? 'From' : 'Give to');
  const onList = person && !people.includes(person) ? [...people, person] : people;

  const submit = () => save(async () => {
    await repo.savePayment({ personId, moneyIn, amount: paid, method, isAdvance, photos, day });
    toast.success(`${person!.name} · ${rs(paid)} · ${t('Saved')}`);
    leave(`/${person!.type === 'Workshop' ? 'workshops' : 'people'}/${person!.id}`);
  });

  // Buyers and workshops owe us with a plus; for everyone else plus is what we owe them.
  const theyOwe = person && (person.type === 'Buyer' || person.type === 'Workshop' ? person.balance : -person.balance);
  const after = (theyOwe ?? 0) + (moneyIn ? -paid : paid);
  const see = person?.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance';
  const cash = <Line label={t('Cash in hand after')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash + (moneyIn ? paid : -paid), rsMinus)} />;
  const result = isAdvance ? { label: t('Advance after'), value: person ? moneyFor(workspace, 'SeeAdvance', advanceLeft(person) + paid, rsMinus) : rs(paid) }
    : { label: t(after >= 0 ? 'Still to take' : 'Still to give'), value: person ? moneyFor(workspace, see, Math.abs(after)) : rs(paid), tone: person && can(see) && after ? (after > 0 ? 'good' as const : 'bad' as const) : undefined };

  return <FormLayout title={t(moneyIn ? 'Money in' : isAdvance ? 'Give advance' : 'Money out / advance')} subtitle={t(moneyIn ? 'Payment taken from a buyer' : 'Advance or payment to anyone')}
    form={form} boxes={['personId', 'amount', 'day']} onSubmit={submit} action={t(moneyIn ? 'Save payment' : 'Save')} bar={person ? result : { label: t('Amount'), value: rs(paid) }}
    summary={<>
      {person && <Line label={t(isAdvance ? 'Advance with them now' : (theyOwe ?? 0) >= 0 ? 'Owes you now' : 'You owe now')} value={isAdvance ? moneyFor(workspace, 'SeeAdvance', advanceLeft(person), rsMinus) : moneyFor(workspace, see, Math.abs(theyOwe ?? 0))} />}
      <Line label={t(isAdvance ? 'This advance' : 'This payment')} value={rs(paid)} />
      {person && <Result {...result} />}
      {method === 'Cash' && cash}
    </>}>
    <SegmentedControl tone="solid" aria-label={t('Payment')} options={[['in', t('Money in')], ['out', t('Money out')]]} value={direction} onChange={(way) => void navigate(`/money-${way}?${params}`, { replace: true })} />
    <Panel><div className="space-y-3.5">
      <PersonField label={side} title={side} placeholder={t('Choose a person')} people={onList} chosen={personId ? [personId] : []} onChange={([id]) => setPerson(id ?? '')} detail={(p) => `${t(typeLabel[p.type])} · ${p.city}`} error={errorOf('personId')} />
      <div className="grid gap-3 tab:grid-cols-2">
        <NumberField label={t('Amount')} placeholder="Rs 0" value={amount} onText={setAmount} error={errorOf('amount')} required />
        <DateField label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
      </div>
      <Group label={t('Paid by')}><Chips label={t('Paid by')} options={payMethods.map((m) => [m, t(m)] as const)} value={method} onChange={setMethod} /></Group>
      {!moneyIn && <Toggle label={t('This is advance')} checked={advanceOn} onChange={(event) => setAdvance(event.target.checked)} />}
      {isAdvance && person?.type === 'Labourer' && <Notice title={t('Cut from his wages later')}>{t('It is cut when you pay his wages.')}</Notice>}
      <PhotosField label={t(moneyIn ? 'Add receipt photo' : 'Add photo')} ids={photos} onChange={setPhotos} />
    </div></Panel>
  </FormLayout>;
}
