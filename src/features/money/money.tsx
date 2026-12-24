import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronDown } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { int, fullDay, rs, rsMinus, rupees, today } from '../../data/format';
import { payMethods, type PayMethod, type Person } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, DropdownMenu, SegmentedControl } from '../../ui';
import Saved from '../records/saved';
import { DateField, NumberField, PhotosField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { moneyFor, useWorkspace } from '../workspace/workspace';
import { allDue, balanceAfter, type PayKind } from './payment';
import Who from './who';

const kindLabel: Record<PayKind, string> = { In: 'Money in', Out: 'Money out', Advance: 'Advance' };

/** Money in, money out or an advance: who, how much, save. The balance after it shows beside the button. */
export default function Money({ direction }: { direction: 'in' | 'out' }) {
  const [params] = useSearchParams();
  const [start, setStart] = useState(() => ({ round: 0, personId: params.get('person') ?? '', kind: (direction === 'in' ? 'In' : params.has('advance') ? 'Advance' : 'Out') as PayKind }));
  return <MoneyForm key={start.round} personId={start.personId} firstKind={start.kind} onAgain={(kind) => setStart({ round: start.round + 1, personId: '', kind })} />;
}

interface Done { entryId: string; person: Person; paid: number; after: { words: string; amount: number } }

function MoneyForm({ personId: opened, firstKind, onAgain }: { personId: string; firstKind: PayKind; onAgain: (kind: PayKind) => void }) {
  const { t } = useLanguage();
  const leave = useLeave();
  const workspace = useWorkspace();
  const { people, byId, repo, business, can } = workspace;
  const [kind, setKind] = useState(firstKind);
  const [personId, setPerson] = useState(opened);
  // Counts the choices, so the amount box takes the cursor after each one.
  const [picked, setPicked] = useState(0);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayMethod>('Cash');
  const [photos, setPhotos] = useState<string[]>([]);
  const [day, setDay] = useState(today);
  const [done, setDone] = useState<Done>();
  const person = byId.get(personId);
  const paid = rupees(amount);
  const form = useSave();
  const { save, errorOf, clear } = form;
  // A person opened from their own page shows even to staff whose cities leave them out.
  const onList = person && !people.includes(person) ? [...people, person] : people;
  const see = person && can(person.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance') ? person : undefined;
  const after = see && balanceAfter(see, kind, paid);
  const due = see ? allDue(see, kind) : 0;
  const path = (p: Person) => `/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`;

  const submit = () => {
    if (!person || paid <= 0) return;
    // Worked out before saving: afterwards the balance already has this payment in it.
    const left = balanceAfter(person, kind, paid);
    void save(async () => setDone({ entryId: await repo.savePayment({ personId, moneyIn: kind === 'In', amount: paid, method, isAdvance: kind === 'Advance', photos, day }), person, paid, after: left }), () => window.scrollTo(0, 0));
  };

  if (done) {
    const balance = done.after.amount ? rs(done.after.amount) : t('Nothing due');
    return <Saved title={t('Payment')} text={t('The balance is updated.')} entryId={done.entryId} again={t('Add another payment')} onAgain={() => onAgain(kind)} onDone={() => leave(path(done.person))}
      share={[`${kindLabel[kind]} · ${fullDay(day)}`, `${done.person.name}: ${rs(done.paid)}`].join('\n')}>
      <Line label={t(kindLabel[kind])} value={done.person.name} /><Line label={t('Amount')} value={rs(done.paid)} /><Line label={t('Paid by')} value={t(method)} /><Line label={t('Date')} value={fullDay(day)} />
      {can(done.person.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance') && <Result label={t(done.after.words)} value={balance} />}
    </Saved>;
  }

  const action = !person ? t('Choose a person') : paid <= 0 ? t('Type the amount') : t('Save');
  const shown = after && { label: t(after.words), value: after.amount ? rs(after.amount) : t('Nothing due') };

  return <FormLayout title={t('Payment')} form={form} boxes={['amount', 'day']} onSubmit={submit} action={action} off={!person || paid <= 0} compact bar={shown}
    actions={<DateField variant="text" label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />}
    summary={<>
      <Line label={t(kindLabel[kind])} value={rs(paid)} />
      {shown && <Result {...shown} />}
      {method === 'Cash' && <Line label={t('Cash in hand after')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash + (kind === 'In' ? paid : -paid), rsMinus)} />}
    </>}>
    <SegmentedControl tone="solid" aria-label={t('Payment')} options={(['In', 'Out', 'Advance'] as const).map((one) => [one, t(kindLabel[one])] as const)} value={kind}
      onChange={(next) => {
        // Another kind of payment is with someone else, unless this page was opened for one person.
        if (!opened) setPerson('');
        setKind(next);
        clear();
      }} />
    <Who kind={kind} people={onList} chosen={person} onPick={(id) => { setPerson(id); setPicked(picked + 1); clear(); }} />
    <Card>
      {/* "Rs 100,000" as on the phone app: it reads left to right in Urdu too. */}
      <div dir="ltr" className="flex items-baseline gap-2 text-3xl font-extrabold">
        <span aria-hidden="true" className={amount ? 'text-ink' : 'text-muted'}>Rs</span>
        <div className="min-w-0 flex-1">
          <NumberField key={picked} autoFocus={picked > 0} aria-label={t('Amount')} placeholder="0" value={amount} onText={(text) => setAmount(text && int(rupees(text)))} error={errorOf('amount')} className="border-transparent! px-1! text-3xl! font-extrabold" />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <DropdownMenu align="left" items={payMethods.map((one) => ({ label: t(one), onClick: () => setMethod(one) }))}
          trigger={<button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-semibold text-body" aria-label={`${t('Paid by')}: ${t(method)}`} aria-haspopup="menu">{t(method)}<ChevronDown aria-hidden="true" className="text-muted" /></button>} />
        {due > 0 && due !== paid && <button type="button" className="btn btn-text" onClick={() => setAmount(int(due))}>{t('All')} {rs(due)}</button>}
      </div>
    </Card>
    <PhotosField label={t('Add receipt photo')} ids={photos} onChange={setPhotos} />
  </FormLayout>;
}
