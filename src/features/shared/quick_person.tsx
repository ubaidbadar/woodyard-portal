import type { PersonType } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { useWorkspace } from '../workspace/workspace';
import QuickPersonFields, { blankQuick, nameOf, saveQuick } from './quick_person_fields';
import { SaveButton, SaveError } from './basics';
import useFields from '../../hooks/useFields';

/** Adds someone from inside a pop-up over another form, so what was typed under it stays. Not a <form>: it sits inside one. */
export default function QuickPerson({ type, action, onAdded }: { type: PersonType; action: string; onAdded: (name: string, id: string) => void }) {
  const { t } = useLanguage();
  const { business, repo } = useWorkspace();
  const [form, set] = useFields(() => blankQuick(business.cityId));
  const saving = useSave();
  const { errorOf, save, clear } = saving;
  return <div className="space-y-3.5" onInput={clear}>
    <QuickPersonFields type={type} form={form} onForm={set} errorOf={errorOf} />
    <SaveError form={saving} boxes={['name', 'city', 'phone']} />
    <SaveButton form={saving} type="button" className="btn btn-primary btn-large" onClick={() => save(async () => { const id = await saveQuick(repo, type, form); onAdded(nameOf(form), id); })}>{t(action)}</SaveButton>
  </div>;
}
