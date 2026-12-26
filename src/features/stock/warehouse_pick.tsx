import PickMenu from '../shared/pick_menu';
import { useWorkspace } from '../workspace/workspace';

/** The warehouse as words in a form's top line. With only one there is nothing to choose. */
export default function WarehousePick({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const { warehouses } = useWorkspace();
  if (warehouses.length < 2) return null;
  // Two warehouses in one city need their full names.
  const words = (w: (typeof warehouses)[number]) => (warehouses.filter(({ city }) => city === w.city).length > 1 ? w.name : w.city) || w.name || w.city;
  return <PickMenu label={label} options={warehouses.map((w) => [w.id, words(w)] as const)} value={value} onChange={onChange} />;
}
