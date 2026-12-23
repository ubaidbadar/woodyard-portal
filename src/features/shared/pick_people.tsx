import { useState } from 'react';
import { Check, ChevronDown, Plus, Search } from 'lucide-react';
import { matchPeople } from '../../data/lists';
import type { Person, PersonType } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { formInputBaseClasses } from '../../utils/styles';
import { FieldError } from '../../ui/field';
import Modal from '../../ui/modal';
import { TextField } from './fields';
import { useWorkspace } from '../workspace/workspace';
import { Face } from './parts';
import QuickPerson from './quick_person';

const addWords: Partial<Record<PersonType, { title: string; action: string }>> = {
  Labourer: { title: 'New labourer', action: 'Add labourer' }, Workshop: { title: 'New workshop', action: 'Add workshop' }, Buyer: { title: 'New buyer', action: 'Add buyer' },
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
  /** Shows "New ..." under the list, which adds someone of this type right here. */
  add?: PersonType;
}

/** A tick box for several, a round one for a single choice. */
export function Mark({ on, several }: { on: boolean; several?: boolean }) {
  return <span aria-hidden="true" className={`inline-flex size-5 shrink-0 items-center justify-center border-2 ${several ? 'rounded-chip' : 'rounded-full'} ${on ? 'border-action' : 'border-border'} ${on && several ? 'bg-action text-on-accent' : ''}`}>
    {on && (several ? <Check className="size-3.5" /> : <span className="size-2.5 rounded-full bg-action" />)}
  </span>;
}

function PickPeoplePanel({ title, people, chosen, several, everyone, onChange, detail, add, ...tools }: PickPeopleProps & OverlayProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const found = matchPeople(people, text);
  const words = add && addWords[add];
  if (adding && add && words) return <Modal {...tools} title={t(words.title)}><QuickPerson type={add} action={words.action} onAdded={(_name, id) => { onChange(several ? [...chosen, id] : [id]); if (several) setAdding(false); else tools.close(); }} /></Modal>;
  return <Modal {...tools} title={title} footer={several ? <div className="flex w-full gap-2.5">{chosen.length > 0 && <button type="button" className="btn btn-outline" onClick={() => onChange([])}>{t('Clear')}</button>}<button type="button" className="btn btn-primary flex-1" onClick={tools.close}>{t('Done')}{chosen.length > 0 && ` · ${chosen.length}`}</button></div> : undefined}>
    <div className="space-y-2">
      {people.length > 3 && <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Name, phone or city')} value={text} onText={setText} autoFocus />}
      <div>
        {everyone && !text && <button type="button" className="row" aria-pressed={!chosen.length} onClick={() => onChange([])}><span className="flex-1 font-semibold text-ink">{everyone}</span><Mark on={!chosen.length} several={several} /></button>}
        {found.map((p) => {
          const on = chosen.includes(p.id);
          return <button key={p.id} type="button" className="row" aria-pressed={on} onClick={() => {
            if (several) onChange(on ? chosen.filter((id) => id !== p.id) : [...chosen, p.id]);
            else { onChange([p.id]); tools.close(); }
          }}>
            <Face name={p.name} photo={p.photo} />
            <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{p.name}</span><span className="sub">{detail(p)}</span></span>
            <Mark on={on} several={several} />
          </button>;
        })}
        {!found.length && <p className="py-6 text-center text-sm text-muted">{t('Nothing found')}</p>}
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
  return <div className="space-y-1.5">
    <p className="text-[0.8125rem] font-semibold text-body">{label}</p>
    <PickPeople {...props} component={({ open }) => <button type="button" aria-label={`${label}: ${person?.name ?? placeholder}`} onClick={open} aria-invalid={Boolean(error)} className={`${formInputBaseClasses} flex h-12 cursor-pointer items-center justify-between gap-2 text-start`}>
      <span className={`min-w-0 truncate ${person ? '' : 'text-subtle'}`}>{person ? [person.name, props.detail(person)].filter(Boolean).join(' · ') : placeholder}</span><ChevronDown aria-hidden="true" className="text-muted" />
    </button>} />
    <FieldError id="">{error}</FieldError>
  </div>;
}
