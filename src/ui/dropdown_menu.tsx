import { useState, type CSSProperties, type ElementType, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import useShow from '../hooks/useShow';

/** How near the menu comes to the side of the screen, where the cards end too, and to its button. */
const SIDE = 16;
const GAP = 8;

export interface DropdownMenuItem {
  label: string;
  onClick: () => void;
  icon?: ElementType;
  danger?: boolean;
  disabled?: boolean;
  /** The icon stands at the end, where the check marks are. */
  iconEnd?: boolean;
  /** One of a choice: true shows the check mark. */
  chosen?: boolean;
  /** The menu stays open after a tap, to choose more. */
  stays?: boolean;
  /** Small grey words above this item, where a group begins. */
  heading?: string;
}

export interface DropdownMenuProps {
  /** What a screen reader calls the menu. */
  label: string;
  items: DropdownMenuItem[];
  /** The side of the button that the menu lines up with. */
  align?: 'start' | 'end';
  /** The button: spread these on it. */
  trigger: (props: { onClick: (event: MouseEvent<HTMLElement>) => void; 'aria-haspopup': 'menu'; 'aria-expanded': boolean }) => ReactNode;
}

/** Under the button, or above it where there is more room, in line with the button and with the cards. */
function placeAt(button: HTMLElement, align: 'start' | 'end'): CSSProperties {
  const at = button.getBoundingClientRect();
  // On the top line of a page the menu ends where the cards end, whichever icon opened it.
  const line = button.closest('header')?.getBoundingClientRect() ?? at;
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const right = (align === 'end') !== (getComputedStyle(button).direction === 'rtl');
  const under = height - at.bottom - GAP - SIDE;
  const over = at.top - GAP - SIDE;
  return {
    ...(right ? { right: Math.max(SIDE, width - line.right) } : { left: Math.max(SIDE, line.left) }),
    ...(under >= Math.min(over, 240) ? { top: at.bottom + GAP, maxHeight: under } : { bottom: height - at.top + GAP, maxHeight: over }),
  };
}

/** A small menu under its button: more actions, or a choice of a few words. It is as wide as its words. Long lists are a `BottomSheet`. */
export default function DropdownMenu({ label, items, align = 'end', trigger }: DropdownMenuProps) {
  const { state, open, close } = useShow();
  const [place, setPlace] = useState<CSSProperties>();
  const [byKey, setByKey] = useState(false);
  const isOpen = state === 'active';

  const show = (event: MouseEvent<HTMLElement>) => {
    setPlace(placeAt(event.currentTarget, align));
    // A press of Enter is a click without a mouse: the first item is ready then.
    setByKey(event.detail === 0);
    open();
  };

  const move = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Tab') return close();
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('button:enabled')];
    const now = buttons.indexOf(document.activeElement as HTMLElement);
    buttons.at(now < 0 ? Math.min(step, 0) : (now + step) % buttons.length)?.focus();
  };

  return <>
    {trigger({ onClick: show, 'aria-haspopup': 'menu', 'aria-expanded': isOpen })}
    {isOpen && createPortal(<div className="fixed inset-0 z-50" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div role="menu" aria-label={label} tabIndex={-1} ref={byKey ? focusFirst : focusSelf} style={place} onKeyDown={move}
        className="absolute min-w-38 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-line bg-surface p-1.5 text-start shadow-menu outline-hidden animate-pop-in motion-reduce:animate-none">
        {items.map((item) => <MenuItem key={item.label} item={item} close={close} />)}
      </div>
    </div>, document.body)}
  </>;
}

const focusSelf = (menu: HTMLElement | null) => menu?.focus();
const focusFirst = (menu: HTMLElement | null) => menu?.querySelector<HTMLElement>('button:enabled')?.focus();

function MenuItem({ item, close }: { item: DropdownMenuItem; close: () => void }) {
  const { label, icon: Icon, danger, disabled, chosen, stays, heading, iconEnd, onClick } = item;
  const choice = chosen !== undefined;
  const look = danger ? 'text-danger-600 hover:bg-danger-50 focus-visible:bg-danger-50' : `hover:bg-tint focus-visible:bg-tint ${chosen ? 'font-bold text-ink' : 'text-body'}`;
  return <>
    {/* The same room above these words as under the last item. */}
    {heading && <p className="px-3.5 pt-3 pb-0.5 text-[0.8125rem] text-muted">{heading}</p>}
    <button type="button" role={!choice ? 'menuitem' : stays ? 'menuitemcheckbox' : 'menuitemradio'} aria-checked={choice ? chosen : undefined} tabIndex={-1} disabled={disabled}
      onClick={() => { if (!stays) close(); onClick(); }}
      className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-pill px-3.5 text-start text-[0.9375rem] font-semibold whitespace-nowrap transition-colors outline-hidden disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled) ${choice && !chosen ? 'pe-11' : ''} ${look}`}>
      {Icon && !iconEnd && <Icon aria-hidden="true" className="size-4.5" />}
      {label}
      {Icon && iconEnd && <Icon aria-hidden="true" className="ms-auto size-4.5" />}
      {chosen && <Check aria-hidden="true" className="ms-auto size-4.5 text-accent" />}
    </button>
  </>;
}
