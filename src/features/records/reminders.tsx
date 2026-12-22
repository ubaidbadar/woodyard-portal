import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, Plus } from 'lucide-react';
import { dayMonth, rs, rupees, shiftDay, today } from '../../data/format';
import { reminderLabel, typeLabel, UserError, type ReminderKind } from '../../data/model';
import { toReminder } from '../../data/read';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Checkbox, Chips, toast } from '../../ui';
import Modal from '../../ui/modal';
import { DateField, NumberField, TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Notice, Panel, QueryState } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { useRecords, useWorkspace } from '../workspace/workspace';

function AddReminderPanel({ personId = '', ...tools }: OverlayProps & { personId?: string }) {
  const { t } = useLanguage();
  const { people, repo } = useWorkspace();
  const [who, setWho] = useState(personId);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(shiftDay(today(), 1));
  const [note, setNote] = useState('');
  const { busy, error, errorOf, save, clear } = useSave();
  return <Modal {...tools} title={t('Add reminder')}>
    <div className="space-y-4" onInput={clear} onClick={(event) => { if (!(event.target as HTMLElement).closest('.btn-primary')) clear(); }}>
      <PersonField label={t('Who')} title={t('Who')} placeholder={t('Choose a person')} people={people} chosen={who ? [who] : []} onChange={([id]) => setWho(id ?? '')} detail={(p) => t(typeLabel[p.type])} error={errorOf('personId')} />
      <div className="grid grid-cols-2 gap-3"><NumberField label={t('Amount')} value={amount} onText={setAmount} /><DateField label={t('Date')} max={undefined} min={today()} value={day} onText={setDay} /></div>
      <TextField label={t('Note (optional)')} placeholder={t('Promised on phone')} value={note} onText={setNote} />
      {error && !errorOf('personId') && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => { if (!day) throw new UserError('Choose the date'); await repo.addReminder(who, rupees(amount), day, note); toast.success(t('Reminder added')); }, tools.close)}>{t('Add reminder')}</button>
    </div>
  </Modal>;
}
export const AddReminder = withOverlay(AddReminderPanel) as (props: { personId?: string; component: OverlayTrigger }) => React.ReactNode;

export default function Reminders() {
  const { t } = useLanguage();
  const { repo, byId } = useWorkspace();
  const [kind, setKind] = useState<ReminderKind | 'All'>('All');
  const query = useRecords('reminders', toReminder, { order: 'day' });
  const now = today();
  const week = shiftDay(now, 7);
  return <Page title={t('Reminders')} actions={<AddReminder component={({ open }) => <button className="btn btn-outline btn-icon shrink-0" aria-label={t('Add reminder')} title={t('Add reminder')} onClick={open}><Plus aria-hidden="true" /></button>} />}>
    <Chips label={t('Type')} options={[['All', t('All')] as const, ...(['ToTake', 'ToPay', 'Wages'] as const).map((k) => [k, t(reminderLabel[k])] as const)]} value={kind} onChange={setKind} />
    <QueryState query={query}>{(all) => {
      const list = all.filter((r) => kind === 'All' || r.kind === kind);
      const groups = ([['Today', list.filter((r) => !r.done && r.day <= now)], ['This week', list.filter((r) => !r.done && r.day > now && r.day <= week)],
        ['Later', list.filter((r) => !r.done && r.day > week)], ['Done', list.filter((r) => r.done)]] as const).filter(([, items]) => items.length);
      if (!groups.length) return <Panel><Empty icon={Bell} title={t('No reminders')} text={t('Add one for a payment you have to take or give.')} /></Panel>;
      return <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-2">{groups.map(([title, items]) => <Panel key={title} title={t(title)}>
        {items.map((r) => {
          const p = byId.get(r.personId ?? '');
          return <div key={r.id} className="row">
            <Checkbox aria-label={`${t('Done')}: ${r.title} ${r.detail}`} checked={r.done} onChange={() => void repo.setReminderDone(r.id, !r.done).catch(() => toast.error(t('Could not save. Try again.')))} />
            <span className="min-w-0 flex-1"><span className={`block font-bold ${r.done ? 'text-muted line-through' : 'text-ink'}`}>{t(r.title)}</span><span className="sub">{p ? <Link className="text-accent" to={`/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`}>{r.detail}</Link> : r.detail} · {dayMonth(r.day)}</span></span>
            {r.amount > 0 && <span className="amount text-sm">{rs(r.amount)}</span>}
          </div>;
        })}
      </Panel>)}</div>;
    }}</QueryState>
    <p className="text-sm text-muted">{t('Your phone gives the notification at 9 AM on the day.')}</p>
  </Page>;
}
