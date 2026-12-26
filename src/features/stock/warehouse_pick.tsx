import { useLanguage } from '../../i18n/language';
import PickMenu from '../shared/pick_menu';
import { useWorkspace } from '../workspace/workspace';

/** The warehouse as words in a form's top line; with `workshops` a truck can also be filled straight at them, which is ''. With one choice there is nothing to choose. */
export default function WarehousePick({ label, value, onChange, workshops }: { label: string; value: string; onChange: (id: string) => void; workshops?: boolean }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  // Two warehouses in one city need their full names.
  const words = (w: (typeof warehouses)[number]) => (warehouses.filter(({ city }) => city === w.city).length > 1 ? w.name : w.city) || w.name || w.city;
  const options = [...(workshops ? [['', t('Workshops')] as const] : []), ...warehouses.map((w) => [w.id, words(w)] as const)];
  return options.length > 1 && <PickMenu label={label} options={options} value={value} onChange={onChange} />;
}
