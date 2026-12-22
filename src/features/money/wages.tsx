import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { rs, rupees } from '../../data/format';
import { advanceLeft, owedByMe, UserError, wagesDue, type Person } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast, Toggle } from '../../ui';
import { NumberField } from '../shared/fields';
import FormPage from '../shared/form_page';
import { Line } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { moneyFor, useWorkspace } from '../workspace/workspace';

/** Pay a labourer: part from the advance he already has, the rest in cash. */
export default function Wages() {
  const { id } = useParams();
  const { byId } = useWorkspace();
  const [personId, setPerson] = useState(id ?? '');
  return <WagesForm key={personId} person={byId.get(personId)} onPerson={setPerson} />;
}

function WagesForm({ person: p, onPerson }: { person?: Person; onPerson: (id: string) => void }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const workspace = useWorkspace();
  const { people, repo } = workspace;
  // His balance already has the advance taken off, so cash starts at what is still owed.
  const [useAdvance, setUse] = useState(true);
  const [cut, setCut] = useState(p ? String(Math.max(0, Math.min(wagesDue(p), advanceLeft(p)))) : '');
  const [cash, setCash] = useState(p ? String(owedByMe(p)) : '');
  const { busy, error, errorOf, save, clear } = useSave();
  const fromAdvance = useAdvance ? rupees(cut) : 0;
  const money = (amount: number) => moneyFor(workspace, 'SeeAdvance', amount);
  return <FormPage title={t('Pay wages')} note="Saved in his ledger" busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    if (!p) throw new UserError('Choose a labourer.', 'person');
    await repo.payWages(p.id, fromAdvance, rupees(cash));
    toast.success(`${p.name} · ${rs(fromAdvance + rupees(cash))} · ${t('Saved')}`);
    void navigate(`/people/${p.id}`, { replace: true });
  })}>
    <PersonField label={t('Labourer')} title={t('Labourers')} placeholder={t('Choose a labourer')} people={people.filter((x) => x.type === 'Labourer')} chosen={p ? [p.id] : []} onChange={([id]) => onPerson(id ?? '')}
      detail={(x) => `${t('You owe')} ${money(owedByMe(x))}`} error={errorOf('person')} />
    {p && <>
      <div className="space-y-2 rounded-control bg-tint p-3">
        <Line label={t('Wages not settled')} value={money(wagesDue(p))} />
        <Line label={t('Advance he has')} value={money(advanceLeft(p))} />
        <Line label={t('You owe him')} value={money(owedByMe(p))} strong />
      </div>
      <Toggle label={t('Cut from advance')} checked={useAdvance} onChange={(event) => setUse(event.target.checked)} />
      <div className="grid grid-cols-2 gap-4">
        {useAdvance && <NumberField label={t('Cut from advance')} value={cut} onText={setCut} error={errorOf('fromAdvance')} />}
        <NumberField label={t('Pay in cash')} value={cash} onText={setCash} error={errorOf('cash')} />
      </div>
      <div className="space-y-2">
        <Line label={t('You will owe him')} value={money(Math.max(0, owedByMe(p) - rupees(cash)))} />
        <Line label={t('Advance left after this')} value={money(advanceLeft(p) - fromAdvance)} />
      </div>
    </>}
  </FormPage>;
}
