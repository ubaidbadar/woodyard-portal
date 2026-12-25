import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu } from '../../ui';
import { useWorkspace } from '../workspace/workspace';

/** The warehouse as words in a form's top line. With only one there is nothing to choose. */
export default function WarehousePick({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  if (warehouses.length < 2) return null;
  const chosen = warehouses.find((w) => w.id === value);
  // Two warehouses in one city need their full names.
  const short = chosen && ((warehouses.filter((w) => w.city === chosen.city).length > 1 ? chosen.name : chosen.city) || chosen.name);
  return <DropdownMenu items={warehouses.map((w) => ({ label: w.name || w.city, onClick: () => onChange(w.id) }))}
    trigger={<button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1 font-semibold whitespace-nowrap text-ink" aria-label={`${label}: ${chosen?.name ?? ''}`} aria-haspopup="menu"><span className="max-w-26 truncate">{short ?? t('Warehouse')}</span><ChevronDown aria-hidden="true" className="text-muted" /></button>} />;
}
