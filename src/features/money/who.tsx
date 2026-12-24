import { ChevronDown, Plus } from 'lucide-react';
import { rs } from '../../data/format';
import { place, typeLabel, type Person, type PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { Face, RowText } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { useWorkspace } from '../workspace/workspace';
import { dueLine, likelyFirst, suggested, type PayKind } from './payment';

const words: Record<PayKind, string> = { In: 'Who gave you money?', Out: 'Who are you paying?', Advance: 'Who gets the advance?' };
const newTypes: Record<PayKind, PersonType[]> = { In: ['Buyer', 'Workshop', 'Other'], Out: ['Workshop', 'Labourer', 'Other'], Advance: ['Workshop', 'Labourer'] };
const tones = { good: 'good', bad: 'bad', accent: 'text-accent', muted: 'text-muted' };

interface Props { kind: PayKind; people: Person[]; chosen?: Person; onPick: (id: string) => void }

/** Three likely people as rows. Once one is chosen only that row stays, and a tap on it changes the person. */
export default function Who({ kind, people, chosen, onPick }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const see = (p: Person) => can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance');
  const due = (p: Person) => {
    const line = dueLine(p, kind);
    return { text: [t(line.words), line.amount !== undefined && rs(line.amount)].filter(Boolean).join(' '), tone: tones[line.tone] };
  };
  const row = (p: Person) => <>
    <Face name={p.name} photo={p.photo} />
    <RowText title={p.name}>
      <span className={`block truncate text-[0.8125rem] font-semibold ${see(p) ? due(p).tone : 'text-muted'}`}><bdi>{see(p) ? due(p).text : `${t(typeLabel[p.type])} · ${place(p)}`}</bdi></span>
    </RowText>
  </>;
  const everyone = (component: (tools: { open: () => void }) => React.ReactNode) => <PickPeople title={t('Choose a person')} people={likelyFirst(people, kind)} chosen={chosen ? [chosen.id] : []} add={newTypes[kind]} component={component}
    onChange={([id]) => { if (id) onPick(id); }} detail={(p) => [t(typeLabel[p.type]), p.city, see(p) && due(p).text].filter(Boolean).join(' · ')} />;
  const likely = suggested(people, kind);

  return <section className="space-y-2">
    <div className="flex items-center justify-between gap-3">
      <h2 className="h6">{t(words[kind])}</h2>
      {everyone(({ open }) => <button type="button" className="btn btn-outline btn-icon" aria-label={t('Choose a person')} title={t('Choose a person')} onClick={open}><Plus aria-hidden="true" /></button>)}
    </div>
    <Card padding="none" className="px-4 py-1">
      {chosen ? everyone(({ open }) => <button type="button" className="row" onClick={open}>{row(chosen)}<ChevronDown aria-hidden="true" className="shrink-0 text-muted" /></button>)
        : likely.length ? likely.map((p) => <button key={p.id} type="button" className="row" onClick={() => onPick(p.id)}>{row(p)}</button>)
          : everyone(({ open }) => <button type="button" className="row" onClick={open}><RowText title={t('Nobody added yet')} detail={t('Tap to add a person')} /></button>)}
    </Card>
  </section>;
}
