import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { matchPeople } from '../../data/lists';
import type { Person, PersonType } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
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
  /** Shows "New ..." under the list, which adds someone of this type right here. */
  add?: PersonType;
}

function PickPeoplePanel({ title, people, chosen, several, onChange, detail, add, ...tools }: PickPeopleProps & OverlayProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  const found = matchPeople(people, text);
  const words = add && addWords[add];
  if (adding && add && words) return <Modal {...tools} title={t(words.title)}><QuickPerson type={add} action={words.action} onAdded={() => setAdding(false)} /></Modal>;
  return <Modal {...tools} title={title} footer={several ? <button type="button" className="btn btn-primary w-full" onClick={tools.close}>{t('Done')}</button> : undefined}>
    <div className="space-y-2">
      {people.length > 6 && <TextField type="search" aria-label={t('Search')} placeholder={t('Name, phone or city')} value={text} onText={setText} autoFocus />}
      <div>
        {found.map((p) => {
          const on = chosen.includes(p.id);
          return <button key={p.id} type="button" className="row" aria-pressed={on} onClick={() => {
            if (several) onChange(on ? chosen.filter((id) => id !== p.id) : [...chosen, p.id]);
            else { onChange([p.id]); tools.close(); }
          }}>
            <Face name={p.name} photo={p.photo} />
            <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{p.name}</span><span className="sub">{detail(p)}</span></span>
            {on && <Check aria-hidden="true" className="text-accent" />}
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
    <p className="text-sm font-medium text-body">{label}</p>
    <PickPeople {...props} component={({ open }) => <button type="button" aria-label={`${label}: ${person?.name ?? placeholder}`} onClick={open} className={`flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-control border bg-surface px-3 py-2 text-start hover:border-action ${error ? 'border-danger-300' : 'border-border'}`}>
      {person ? <><Face name={person.name} photo={person.photo} /><span className="min-w-0"><span className="block font-bold text-ink">{person.name}</span><span className="sub">{props.detail(person)}</span></span></> : <span className="text-subtle">{placeholder}</span>}
    </button>} />
    {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
  </div>;
}
