import { useState } from 'react';
import { useParams } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { rs, rupees } from '../../data/format';
import { advanceLeft, owedByMe, wagesDue, type Person } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Toggle } from '../../ui';
import Saved from '../records/saved';
import { Group, NumberField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { Line, Notice, Panel, RowText } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { moneyFor, useWorkspace } from '../workspace/workspace';

/** Pay a labourer: part from the advance he already has, the rest in cash. */
export default function Wages() {
  const { id } = useParams();
  const { byId } = useWorkspace();
  const [personId, setPerson] = useState(id ?? '');
  return <WagesForm key={personId} person={byId.get(personId)} onPerson={setPerson} />;
}

interface Done { entryId: string; name: string; cash: number; cut: number }

function WagesForm({ person: p, onPerson }: { person?: Person; onPerson: (id: string) => void }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { people, repo } = workspace;
  const due = p ? wagesDue(p) : 0;
  const has = p ? Math.max(0, advanceLeft(p)) : 0;
  const owe = p ? Math.max(0, owedByMe(p)) : 0;
  const [useAdvance, setUse] = useState(has > 0 && due > 0);
  const [cut, setCut] = useState(String(Math.max(0, Math.min(due, has)) || ''));
  // His balance already has the advance taken off, so cash starts at what is still owed.
  const [cash, setCash] = useState(String(owe || ''));
  const [done, setDone] = useState<Done>();
  const fromAdvance = useAdvance ? rupees(cut) : 0;
  const inCash = rupees(cash);
  const paying = fromAdvance + inCash;
  const money = (amount: number) => moneyFor(workspace, 'SeeAdvance', amount);
  const form = useSave({ person: !p && 'Choose a labourer.' });
  const { save, errorOf } = form;

  if (done) return <Saved title={t('Pay wages')} text={t('The balance is updated.')} entryId={done.entryId} again={t('Pay another labourer')} onAgain={() => { setDone(undefined); onPerson(''); }}>
    <Line label={t('Wages paid')} value={done.name} /><Line label={t('Pay in cash')} value={rs(done.cash)} />
    {done.cut > 0 && <Line label={t('Cut from advance')} value={rs(done.cut)} />}
  </Saved>;

  return <FormLayout title={t('Pay wages')} form={form} boxes={['person', 'fromAdvance', 'cash']} off={!p || paying <= 0}
    action={!p ? t('Choose a labourer') : paying <= 0 ? t('Type the amount') : t('Save')} bar={p && { label: t('Paying'), value: rs(paying) }}
    onSubmit={() => void save(async () => setDone({ entryId: await repo.payWages(p!.id, fromAdvance, inCash), name: p!.name, cash: inCash, cut: fromAdvance }))}>
    <PersonField label={t('Labourer')} title={t('Labourers')} placeholder={t('Choose a labourer')} people={people.filter((x) => x.type === 'Labourer')} chosen={p ? [p.id] : []} onChange={([id]) => onPerson(id ?? '')}
      detail={(x) => `${t('You owe')} ${money(owedByMe(x))}`} error={errorOf('person')} />
    {p && <>
      <Panel><div className="space-y-2.5">
        <Line label={t('Wages not settled')} value={money(due)} />
        <Line label={t('Advance he has')} value={money(has)} />
        <Line label={t('You owe him')} value={money(owe)} strong />
      </div></Panel>
      {has > 0 && <Panel><div className="flex items-center gap-3"><RowText title={t('Cut from advance')} detail={t('Use his advance to pay the wages')} />
        <Toggle aria-label={t('Cut from advance')} checked={useAdvance} onChange={(event) => setUse(event.target.checked)} /></div></Panel>}
      <Group label={t('How much')}><div className="grid auto-cols-fr grid-flow-col gap-3">
        {useAdvance && <NumberField label={t('Cut from advance')} placeholder="Rs 0" value={cut} onText={setCut} error={errorOf('fromAdvance')} />}
        <NumberField label={t('Pay in cash')} placeholder="Rs 0" value={cash} onText={setCash} error={errorOf('cash')} />
      </div></Group>
      {inCash > owe && <Notice tone="wait" icon={TriangleAlert} title={`${rs(inCash - owe)} ${t('more than you owe him.')}`}>{t('You can still save it. He will then owe you this much.')}</Notice>}
      <Panel><div className="space-y-2.5">
        <Line label={t('You will owe him')} value={money(Math.max(0, owe - inCash))} strong />
        <Line label={t('Advance left after this')} value={money(has - fromAdvance)} strong />
      </div></Panel>
    </>}
  </FormLayout>;
}
