import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { int, fullDay, rs, rupees, today } from '../../data/format';
import { payMethods, type Entry, type PayMethod, type Person } from '../../data/model';
import { isPayment, paymentOf, without, type PaymentDraft } from '../../data/postings';
import { toEntry } from '../../data/read';
import useBack from '../../hooks/useBack';
import useDocument from '../../hooks/useDocument';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, DropdownMenu, toast } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import Saved from '../records/saved';
import { DateField, NumberField, PhotosField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import Page from '../shared/page';
import { Line, QueryState } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import { allDue, balanceAfter, type PayKind } from './payment';
import Who, { kindLabel } from './who';

/** Money in, money out or an advance: who, how much, save. The balance after it shows beside the button. */
export default function Money({ direction }: { direction: 'in' | 'out' }) {
  const [params] = useSearchParams();
  const change = params.get('change');
  return change ? <ChangeMoney key={change} id={change} /> : <NewMoney direction={direction} />;
}

/** The same page for a payment that is already saved, with what was typed then. */
function ChangeMoney({ id }: { id: string }) {
  const { t } = useLanguage();
  const { base, byId } = useWorkspace();
  const query = useDocument(`${base}/entries/${id}`, toEntry);
  const entry = query.data;
  if (entry === undefined) return <Page title={t('Edit payment')} back><QueryState query={query} shape="page">{() => null}</QueryState></Page>;
  const old = entry && isPayment(entry) && byId.has(entry.personIds[0]!) ? paymentOf(entry) : null;
  if (!entry || !old) return <Navigate to="/day-book" replace />;
  return <MoneyForm personId={old.personId} firstKind={old.moneyIn ? 'In' : old.isAdvance ? 'Advance' : 'Out'} old={old} entry={entry} onAgain={() => {}} />;
}

function NewMoney({ direction }: { direction: 'in' | 'out' }) {
  const [params] = useSearchParams();
  const [start, setStart] = useState(() => ({ round: 0, personId: params.get('person') ?? '', kind: (direction === 'in' ? 'In' : params.has('advance') ? 'Advance' : 'Out') as PayKind }));
  return <MoneyForm key={start.round} personId={start.personId} firstKind={start.kind} onAgain={(kind) => setStart({ round: start.round + 1, personId: '', kind })} />;
}

interface Done { entryId: string; person: Person; paid: number; after: { words: string; amount: number } }

interface MoneyFormProps { personId: string; firstKind: PayKind; onAgain: (kind: PayKind) => void; old?: PaymentDraft; entry?: Entry }

function MoneyForm({ personId: opened, firstKind, onAgain, old, entry }: MoneyFormProps) {
  const { t } = useLanguage();
  const { people, byId, repo, can } = useWorkspace();
  const back = useBack('/');
  const form = useSave();
  const [kind, setKind] = useState(firstKind);
  const [personId, setPerson] = useState(opened);
  // Counts the choices, so the amount box takes the cursor after each one.
  const [picked, setPicked] = useState(0);
  const [amount, setAmount] = useState(old ? int(old.amount) : '');
  const [method, setMethod] = useState<PayMethod>(old?.method ?? 'Cash');
  const [photos, setPhotos] = useState<string[]>(old?.photos ?? []);
  const [day, setDay] = useState(old?.day ?? today());
  const [done, setDone] = useState<Done>();
  // The balance without the payment that is being changed, so the one after it is right.
  const now = byId.get(personId);
  const person = now && old?.personId === personId && !form.busy ? without(old, now) : now;
  const paid = rupees(amount);
  const { save, errorOf, clear } = form;
  // A person opened from their own page shows even to staff whose cities leave them out.
  const onList = person && !people.includes(person) ? [...people, person] : people;
  const see = person && can(person.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance') ? person : undefined;
  const after = see && balanceAfter(see, kind, paid);
  const due = see ? allDue(see, kind) : 0;

  const submit = () => {
    if (!person || paid <= 0) return;
    // Worked out before saving: afterwards the balance already has this payment in it.
    const left = balanceAfter(person, kind, paid);
    void save(async () => {
      const entryId = await repo.savePayment({ personId, moneyIn: kind === 'In', amount: paid, method, isAdvance: kind === 'Advance', photos, day, changes: old?.changes });
      if (old) { toast.success(t('Saved')); back(); } else setDone({ entryId, person, paid, after: left });
    });
  };

  if (done) {
    const balance = done.after.amount ? rs(done.after.amount) : t('Nothing due');
    return <Saved title={t('Payment')} text={t('The balance is updated.')} entryId={done.entryId} again={t('Add another payment')} onAgain={() => onAgain(kind)}>
      <Line label={t(kindLabel[kind])} value={done.person.name} /><Line label={t('Amount')} value={rs(done.paid)} /><Line label={t('Paid by')} value={t(method)} /><Line label={t('Date')} value={fullDay(day)} />
      {can(done.person.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance') && <Result label={t(done.after.words)} value={balance} />}
    </Saved>;
  }

  const action = !person ? t('Choose a person') : paid <= 0 ? t('Type the amount') : t('Save');
  const shown = after && { label: t(after.words), value: after.amount ? rs(after.amount) : t('Nothing due') };

  return <FormLayout title={t(old ? 'Edit payment' : 'Payment')} form={form} boxes={['amount', 'day']} onSubmit={submit} action={action} off={!person || paid <= 0} bar={shown}
    actions={<DateField variant="text" label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />}>
    <Who kind={kind} people={onList} chosen={person} onPick={(id) => { setPerson(id); setPicked(picked + 1); clear(); }}
      onKind={(next) => {
        // Another kind of payment is with someone else, unless this page was opened for one person.
        if (!opened) setPerson('');
        setKind(next);
        clear();
      }} />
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
    <PhotosField label={t('Receipt photo')} ids={photos} onChange={setPhotos} />
    {entry && entry.status !== 'Cancelled' && <CancelEntry entry={entry} onDone={back} component={({ open }) => <button type="button" className="min-h-11 cursor-pointer text-sm font-bold bad" onClick={open}>{t('Cancel this entry')}</button>} />}
  </FormLayout>;
}
