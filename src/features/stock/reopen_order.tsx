import type { Truck } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { SaveButton, SaveError } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** Only the owner sees this. */
export default function ReopenOrder({ truck, close }: { truck: Truck; close: () => void }) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const form = useSave();
  return <div className="space-y-3.5">
    <p className="text-sm">{t('You can change it again. The money you received stays, and what you let go is owed again.')}</p>
    <SaveError form={form} />
    <div className="sheet-end grid grid-cols-2 gap-2.5">
      <button type="button" className="btn btn-outline min-h-13" disabled={form.busy} onClick={close}>{t('Keep it closed')}</button>
      <SaveButton form={form} type="button" className="btn btn-primary min-h-13" onClick={() => void form.save(() => repo.reopenTruck(truck.id), close)}>{t('Reopen')}</SaveButton>
    </div>
  </div>;
}
