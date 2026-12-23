import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { rs, rupees } from '../../data/format';
import { advanceLeft, owedByMe, wagesDue, type Person } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import { Group, NumberField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Notice, Panel } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { moneyFor, useWorkspace } from '../workspace/workspace';

/** Pay a labourer: from the advance he already has, in cash, or both. */
export default function Wages() {
  const { id } = useParams();
  const { byId } = useWorkspace();
  const [personId, setPerson] = useState(id ?? '');
  return <WagesForm key={personId} person={byId.get(personId)} onPerson={setPerson} />;
}

type With = 'advance' | 'cash';

function WagesForm({ person: p, onPerson }: { person?: Person; onPerson: (id: string) => void }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const workspace = useWorkspace();
  const { people, repo } = workspace;
  const due = p ? wagesDue(p) : 0;
  const has = p ? Math.max(0, advanceLeft(p)) : 0;
  const [ways, setWays] = useState<With[]>([...(has > 0 && due > 0 ? ['advance' as const] : []), ...(!p || owedByMe(p) > 0 || has === 0 ? ['cash' as const] : [])]);
  const [cut, setCut] = useState(String(Math.max(0, Math.min(due, has)) || ''));
  // His balance already has the advance taken off, so cash starts at what is still owed.
  const [cash, setCash] = useState(p ? String(owedByMe(p) || '') : '');
  const fromAdvance = ways.includes('advance') ? rupees(cut) : 0;
  const inCash = ways.includes('cash') ? rupees(cash) : 0;
  const money = (amount: number) => moneyFor(workspace, 'SeeAdvance', amount);
  const form = useSave({ person: !p && 'Choose a labourer.', ways: p && fromAdvance + inCash <= 0 && 'Type how much you are giving.' });
  const { save, errorOf } = form;
  const tooMuch = p ? inCash - Math.max(0, owedByMe(p)) : 0;
  const after = Math.max(0, due - fromAdvance - inCash);
  return <FormLayout title={t('Pay wages')} subtitle={t('Labourers who are still owed')} form={form} boxes={['person', 'ways', 'fromAdvance', 'cash']} action={t('Save')}
    bar={{ label: t('Paying'), value: rs(fromAdvance + inCash) }}
    onSubmit={() => save(async () => {
      await repo.payWages(p!.id, fromAdvance, inCash);
      toast.success(`${p!.name} · ${rs(fromAdvance + inCash)} · ${t('Saved')}`);
      void navigate(`/people/${p!.id}`, { replace: true });
    })}
    summary={<>
      <Line label={t('Wages due')} value={money(due)} />
      <Line label={t('Advance he has')} value={money(has)} />
      <Result label={t('Wages after this')} value={money(after)} tone={after > 0 ? 'bad' : undefined} />
      <Line label={t('Advance left after')} value={money(has - fromAdvance)} />
      <p className="text-[0.8125rem] text-muted">{t('Saved in his ledger')}</p>
    </>}>
    <Panel><div className="space-y-3.5">
      <PersonField label={t('Labourer')} title={t('Labourers')} placeholder={t('Choose a labourer')} people={people.filter((x) => x.type === 'Labourer')} chosen={p ? [p.id] : []} onChange={([id]) => onPerson(id ?? '')}
        detail={(x) => `${t('You owe')} ${money(owedByMe(x))}`} error={errorOf('person')} />
      {p && <>
        <Group label={t('Pay with')} error={errorOf('ways')}>
          <Chips label={t('Pay with')} options={[['advance', t('Cut from advance')], ['cash', t('Pay in cash')]] as const} value={ways} onChange={(way) => setWays(ways.includes(way) ? ways.filter((other) => other !== way) : [...ways, way])} />
        </Group>
        <div className="grid gap-3 tab:grid-cols-2">
          {ways.includes('advance') && <NumberField label={t('Cut from advance')} placeholder="Rs 0" value={cut} onText={setCut} error={errorOf('fromAdvance')} />}
          {ways.includes('cash') && <NumberField label={t('Pay in cash')} placeholder="Rs 0" value={cash} onText={setCash} error={errorOf('cash')} />}
        </div>
        {tooMuch > 0 && <Notice tone="wait" icon={TriangleAlert} title={`${rs(tooMuch)} ${t('more than you owe him.')}`}>{t('You can still save it. He will then owe you this much.')}</Notice>}
        <p className="text-[0.8125rem] text-muted">{t('Cut from advance uses the money he already has from you.')}</p>
      </>}
    </div></Panel>
  </FormLayout>;
}
