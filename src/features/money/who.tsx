import { ChevronDown, Plus } from 'lucide-react';
import { rs } from '../../data/format';
import { place, typeLabel, type Person, type PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Group } from '../shared/fields';
import { Face, RowText } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import { useWorkspace } from '../workspace/workspace';
import { dueLine, likelyFirst, suggested, type PayKind } from './payment';

const words: Record<PayKind, string> = { In: 'Who gave you money?', Out: 'Who are you paying?', Advance: 'Who gets the advance?' };
const newTypes: Record<PayKind, PersonType[]> = { In: ['Buyer', 'Workshop', 'Other'], Out: ['Workshop', 'Labourer', 'Other'], Advance: ['Workshop', 'Labourer'] };
const tones = { good: 'good', bad: 'bad', accent: 'text-accent', muted: 'text-muted' };

export const kindLabel: Record<PayKind, string> = { In: 'Money in', Out: 'Money out', Advance: 'Advance' };

interface Props { kind: PayKind; onKind: (kind: PayKind) => void; people: Person[]; chosen?: Person; onPick: (id: string) => void }

/** Money in, money out or an advance, and under it three likely people as rows. Once one is chosen only that row stays, and a tap on it changes the person. */
export default function Who({ kind, onKind, people, chosen, onPick }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const see = (p: Person) => can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance');
  const due = (p: Person) => {
    const line = dueLine(p, kind);
    return { text: [t(line.words), line.amount !== undefined && rs(line.amount)].filter(Boolean).join(' '), tone: tones[line.tone] };
  };
  const row = (p: Person) => <>
    <Face name={p.name} photo={p.photo} type={p.type} />
    <RowText title={p.name}>
      <span className={`block truncate text-[0.8125rem] font-semibold ${see(p) ? due(p).tone : 'text-muted'}`}><bdi>{see(p) ? due(p).text : `${t(typeLabel[p.type])} · ${place(p)}`}</bdi></span>
    </RowText>
  </>;
  const everyone = (component: (tools: { open: () => void }) => React.ReactNode) => <PickPeople title={t('Choose a person')} people={likelyFirst(people, kind)} chosen={chosen ? [chosen.id] : []} add={newTypes[kind]} component={component}
    onChange={([id]) => { if (id) onPick(id); }} detail={(p) => [t(typeLabel[p.type]), p.city, see(p) && due(p).text].filter(Boolean).join(' · ')} />;
  const likely = suggested(people, kind);

  const plus = t('Choose a person');
  return <Group label={t(words[kind])} action={everyone(({ open }) => <button type="button" className="btn btn-ghost btn-icon -me-3 text-ink" aria-label={plus} title={plus} onClick={open}><Plus aria-hidden="true" /></button>)}>
    <TabsCard label={t('Payment')} options={(['In', 'Out', 'Advance'] as const).map((one) => [one, t(kindLabel[one])] as const)} value={kind} onChange={onKind}>
      {chosen ? everyone(({ open }) => <button type="button" className="row" onClick={open}>{row(chosen)}<ChevronDown aria-hidden="true" className="shrink-0 text-muted" /></button>)
        : likely.length ? likely.map((p) => <button key={p.id} type="button" className="row" onClick={() => onPick(p.id)}>{row(p)}</button>)
          : everyone(({ open }) => <button type="button" className="row" onClick={open}><RowText title={t('Nobody added yet')} detail={t('Tap to add a person')} /></button>)}
    </TabsCard>
  </Group>;
}
