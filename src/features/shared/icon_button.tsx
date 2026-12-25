import type { ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router';
import { Trash2, type LucideIcon } from 'lucide-react';

const looks = {
  /** On the top line of a page. */
  head: 'head-icon',
  /** At the end of a line on the page: its icon, not its empty edge, lines up with the cards. */
  end: 'btn-ghost -me-3 shrink-0 text-ink',
  /** Takes away what it stands beside. */
  quiet: 'btn-ghost shrink-0 text-muted',
  ghost: 'btn-ghost',
  outline: 'btn-outline shrink-0',
  /** Its own look, from `className`. */
  plain: '',
};

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  /** What a screen reader says, and what shows when the mouse rests on it. */
  label: string;
  look?: keyof typeof looks;
  /** Opens a page. */
  to?: string;
}

/** Every button that is only an icon. */
export default function IconButton({ icon: Icon, label, look = 'head', to, className = '', title = label, ...props }: IconButtonProps) {
  const shared = { className: `btn btn-icon ${looks[look]} ${className}`, 'aria-label': label, title, children: <Icon aria-hidden="true" /> };
  return to ? <Link to={to} {...shared} /> : <button type="button" {...props} {...shared} />;
}

/** The bin beside a line. `label` says what it takes away. */
export const RemoveButton = ({ className = '-me-3', ...props }: Omit<IconButtonProps, 'icon' | 'look' | 'to'>) => <IconButton icon={Trash2} look="quiet" className={className} {...props} />;
