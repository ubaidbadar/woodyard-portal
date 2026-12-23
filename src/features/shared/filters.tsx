import type { ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import useBreakpoints from '../../hooks/useBreakpoints';
import { useLanguage } from '../../i18n/language';
import OverlayPanel from '../../ui/overlay_panel';

interface FiltersProps {
  title?: string;
  /** "Show 5 workshops". */
  show: string;
  onClear: () => void;
  children: ReactNode;
}

/** Every filter list: from the side on wide screens, from the bottom on a phone. Choices work at once; the button closes. */
function FiltersPanel({ title = 'Filters', show, onClear, children, state, close }: FiltersProps & OverlayProps) {
  const { t } = useLanguage();
  const phone = useBreakpoints().width < 700;
  return <OverlayPanel state={state} close={close} from={phone ? 'bottom' : 'right'} aria-modal="true" aria-label={t(title)}
    className={`flex w-full flex-col overflow-hidden bg-surface shadow-lg ${phone ? 'max-h-[88dvh] rounded-t-panel' : 'h-dvh max-w-md rounded-s-panel'}`}>
    {phone && <span aria-hidden="true" className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border" />}
    <div className={`flex shrink-0 items-center gap-2 px-5 pb-2 ${phone ? 'pt-1.5' : 'pt-4'}`}>
      <h2 className="h4 flex-1">{t(title)}</h2>
      <button type="button" className="btn btn-text text-sm text-accent" onClick={onClear}>{t('Clear all')}</button>
      <button type="button" className="btn btn-ghost btn-icon -me-2" aria-label={t('Close')} onClick={close}><X aria-hidden="true" /></button>
    </div>
    <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4">{children}</div>
    <div className="shrink-0 border-t border-line px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]"><button type="button" className="btn btn-primary btn-large" onClick={close}>{show}</button></div>
  </OverlayPanel>;
}
const Filters = withOverlay(FiltersPanel) as (props: FiltersProps & { component: OverlayTrigger }) => ReactNode;
export default Filters;

/** The round button that opens them, with how many are on. */
export function FilterButton({ count, onClick }: { count: number; onClick: () => void }) {
  const { t } = useLanguage();
  return <button type="button" className={`btn btn-outline btn-icon relative shrink-0 ${count ? 'border-action text-accent' : ''}`} aria-label={count ? `${t('Filters')}: ${count}` : t('Filters')} title={t('Filters')} onClick={onClick}>
    <SlidersHorizontal aria-hidden="true" />
    {count > 0 && <span aria-hidden="true" className="absolute -end-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-action text-xs text-on-accent">{count}</span>}
  </button>;
}

/** The filters that are on, each taken away with one press. */
export function ActiveFilters({ filters, onClear }: { filters: { label: string; remove: () => void }[]; onClear: () => void }) {
  const { t } = useLanguage();
  if (!filters.length) return null;
  return <div className="flex flex-wrap items-center gap-2">
    {filters.map((filter) => <button key={filter.label} type="button" className="chip" aria-pressed="true" aria-label={`${t('Remove')}: ${filter.label}`} onClick={filter.remove}>{filter.label}<X aria-hidden="true" /></button>)}
    <button type="button" className="btn btn-text text-sm text-accent" onClick={onClear}>{t('Clear all')}</button>
  </div>;
}
