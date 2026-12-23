import { useState } from 'react';
import type { PersonType } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { useWorkspace } from '../workspace/workspace';
import { Notice } from './parts';
import QuickPersonFields, { blankQuick, nameOf, saveQuick } from './quick_person_fields';

/** Adds someone from inside a pop-up over another form, so what was typed under it stays. Not a <form>: it sits inside one. */
export default function QuickPerson({ type, action, onAdded }: { type: PersonType; action: string; onAdded: (name: string, id: string) => void }) {
  const { t } = useLanguage();
  const { business, repo } = useWorkspace();
  const [form, setForm] = useState(() => blankQuick(business.cityId));
  const { busy, error, errorOf, save, clear } = useSave();
  return <div className="space-y-4" onInput={clear}>
    <QuickPersonFields type={type} form={form} onForm={(part) => setForm({ ...form, ...part })} errorOf={errorOf} />
    {error && !errorOf('name') && !errorOf('city') && !errorOf('phone') && <Notice tone="bad">{error}</Notice>}
    <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => { const id = await saveQuick(repo, type, form); onAdded(nameOf(form), id); })}>{t(action)}</button>
  </div>;
}
