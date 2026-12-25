import { useState } from 'react';
import { Check, Plus, Search, type LucideIcon } from 'lucide-react';
import { matchPeople } from '../../data/lists';
import { typeLabel, type Person, type PersonType } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl } from '../../ui';
import Modal from '../../ui/modal';
import { flip } from '../../utils/flip';
import ChooseBox from './choose_box';
import { TextField } from './fields';
import { useWorkspace } from '../workspace/workspace';
import { Face, RowText } from './parts';
import QuickPerson from './quick_person';

const addWords: Partial<Record<PersonType, { title: string; action: string }>> = {
  Labourer: { title: 'New labourer', action: 'Add labourer' }, Workshop: { title: 'New workshop', action: 'Add workshop' }, Buyer: { title: 'New buyer', action: 'Add buyer' },
  Other: { title: 'New person', action: 'Add person' },
};

interface PickPeopleProps {
  title: string;
  people: Person[];
  chosen: string[];
  /** With `several` the list stays open for more ticks; otherwise the first choice closes it. */
  several?: boolean;
  onChange: (ids: string[]) => void;
  detail: (person: Person) => string;
  /** With `several`: a first line that stands for all of them, chosen while nobody is ticked. */
  everyone?: string;
  /** Shows "New ..." under the list, which adds someone of this type right here; with several, they choose which. */
  add?: PersonType | PersonType[];
  /** A last line that is not a person, such as a cash purchase. */
  extra?: { title: string; detail: string; icon: LucideIcon; onPick: () => void };
}

/** A tick box for several, a round one for a single choice. */
export function Mark({ on, several }: { on: boolean; several?: boolean }) {
  return <span aria-hidden="true" className={`inline-flex size-5 shrink-0 items-center justify-center border-2 ${several ? 'rounded-chip' : 'rounded-full'} ${on ? 'border-action' : 'border-border'} ${on && several ? 'bg-action text-on-accent' : ''}`}>
    {on && (several ? <Check className="size-3.5" /> : <span className="size-2.5 rounded-full bg-action" />)}
  </span>;
}

function PickPeoplePanel({ title, people, chosen, several, everyone, onChange, detail, add, extra, ...tools }: PickPeopleProps & OverlayProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const found = matchPeople(people, text);
  const types = add === undefined ? [] : typeof add === 'string' ? [add] : add;
  const [type, setType] = useState(types[0]);
  const words = types.length > 1 ? addWords.Other : type && addWords[type];
  if (adding && type && words) return <Modal {...tools} title={t(words.title)}>
    {types.length > 1 && <SegmentedControl tone="solid" aria-label={t(words.title)} className="mb-4" options={types.map((kind) => [kind, t(typeLabel[kind])] as const)} value={type} onChange={setType} />}
    <QuickPerson key={type} type={type} action={addWords[type]!.action} onAdded={(_name, id) => { onChange(several ? [...chosen, id] : [id]); if (several) setAdding(false); else tools.close(); }} />
  </Modal>;
  return <Modal {...tools} title={title} footer={several ? <div className="flex w-full gap-2.5">{chosen.length > 0 && <button type="button" className="btn btn-outline" onClick={() => onChange([])}>{t('Clear')}</button>}<button type="button" className="btn btn-primary flex-1" onClick={tools.close}>{t('Done')}{chosen.length > 0 && ` · ${chosen.length}`}</button></div> : undefined}>
    <div className="space-y-2">
      {people.length > 3 && <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Name, phone or city')} value={text} onText={setText} autoFocus />}
      <div>
        {everyone && !text && <button type="button" className="row" aria-pressed={!chosen.length} onClick={() => onChange([])}><span className="flex-1 font-semibold text-ink">{everyone}</span><Mark on={!chosen.length} several={several} /></button>}
        {found.map((p) => {
          const on = chosen.includes(p.id);
          return <button key={p.id} type="button" className="row" aria-pressed={on} onClick={() => {
            if (several) onChange(flip(chosen, p.id));
            else { onChange([p.id]); tools.close(); }
          }}>
            <Face name={p.name} photo={p.photo} type={p.type} />
            <RowText title={p.name} detail={detail(p)} />
            <Mark on={on} several={several} />
          </button>;
        })}
        {!found.length && !extra && <p className="py-6 text-center text-sm text-muted">{t('Nothing found')}</p>}
        {extra && <button type="button" className="row" onClick={() => { extra.onPick(); tools.close(); }}>
          <span className="icon-tile size-9"><extra.icon aria-hidden="true" /></span>
          <RowText title={extra.title} detail={extra.detail} />
        </button>}
      </div>
      {words && can('EditPeople') && <button type="button" className="btn btn-outline w-full" onClick={() => setAdding(true)}><Plus aria-hidden="true" />{t(words.title)}</button>}
    </div>
  </Modal>;
}
/** A searchable list of people in a pop-up, to pick one or several. */
const PickPeople = withOverlay(PickPeoplePanel) as (props: PickPeopleProps & { component: OverlayTrigger }) => React.ReactNode;
export default PickPeople;

/** A box that shows the chosen person and opens the list. */
export function PersonField({ label, error, placeholder, ...props }: PickPeopleProps & { label: string; error?: string; placeholder: string }) {
  const person = props.people.find((p) => p.id === props.chosen[0]);
  return <PickPeople {...props} component={({ open }) => <ChooseBox label={label} error={error} placeholder={placeholder} onClick={open}
    text={person ? [person.name, props.detail(person)].filter(Boolean).join(' · ') : ''} />} />;
}
