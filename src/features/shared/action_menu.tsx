import type { ReactNode } from 'react';
import useBreakpoints from '../../hooks/useBreakpoints';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu, type DropdownMenuItem } from '../../ui';
import BottomSheet from '../../ui/bottom_sheet';

interface SheetProps { title: string; items: DropdownMenuItem[] }

function ActionSheetPanel({ title, items, ...tools }: SheetProps & OverlayProps) {
  return <BottomSheet {...tools} label={title}>
    <h2 className="h4 mb-2">{title}</h2>
    {items.map(({ label, icon: Icon, onClick, danger, disabled }) => <button key={label} type="button" disabled={disabled} className="row min-h-15" onClick={() => { tools.close(); onClick(); }}>
      {Icon && <span className={`icon-tile ${danger ? 'bg-danger-50 text-danger-700' : ''}`}><Icon aria-hidden="true" /></span>}
      <span className={`flex-1 font-semibold ${danger ? 'bad' : 'text-ink'}`}>{label}</span>
    </button>)}
  </BottomSheet>;
}
const ActionSheet = withOverlay(ActionSheetPanel) as (props: SheetProps & { component: OverlayTrigger }) => ReactNode;

/** The actions behind one button: a sheet from the bottom on a phone, as in the app, and a small menu elsewhere. */
export default function ActionMenu({ title, items, button }: { title?: string; items: DropdownMenuItem[]; button: (props: { onClick?: () => void }) => React.ReactElement }) {
  const { t } = useLanguage();
  const phone = useBreakpoints().width < 700;
  if (!phone) return <DropdownMenu items={items} trigger={button({})} />;
  return <ActionSheet title={title ?? t('More')} items={items} component={({ open }) => button({ onClick: open })} />;
}
