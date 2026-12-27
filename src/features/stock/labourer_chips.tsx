import { useState } from 'react';
import { Plus } from 'lucide-react';
import { rateLabel, type Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { flip } from '../../utils/flip';
import PickPeople from '../shared/pick_people';
import IconButton from '../shared/icon_button';

interface Props {
  /** Most used first. */
  labourers: Person[];
  /** Who collected last time. */
  last: string[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}

/** Everyone as a chip in one line that scrolls; "+" stays at its end. */
export default function LabourerChips({ labourers, last, chosen, onChange }: Props) {
  const { t } = useLanguage();
  // Who is chosen at the start comes first. Set only here and from the list, so a chip never moves away under the finger.
  const [front, setFront] = useState(chosen);
  const place = (p: Person) => (front.includes(p.id) ? front.indexOf(p.id) : front.length);
  const same = last.length > 0 && chosen.length === last.length && last.every((id) => chosen.includes(id));

  return <div className="space-y-1.5">
    <p className="flex justify-between gap-3 text-[0.8125rem] font-semibold text-body"><span>{t('Labourers who collected')}</span>
      {chosen.length > 0 && <span className="font-normal text-muted">{same ? t('Same as last time') : `${chosen.length} ${t('chosen')}`}</span>}</p>
    <div className="flex items-center gap-2">
      <div role="group" aria-label={t('Labourers who collected')} className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
        {[...labourers].sort((a, b) => place(a) - place(b)).map((p) => <button key={p.id} type="button" className="chip" aria-pressed={chosen.includes(p.id)} onClick={() => onChange(flip(chosen, p.id))}><bdi>{p.name}</bdi></button>)}
      </div>
      <PickPeople title={t('Labourers')} several people={labourers} chosen={chosen} onChange={(ids) => { setFront(ids); onChange(ids); }} detail={(p) => rateLabel(p) || p.city} add="Labourer"
        component={({ open }) => <IconButton icon={Plus} look="end" label={t('Add labourer')} onClick={open} />} />
    </div>
  </div>;
}
