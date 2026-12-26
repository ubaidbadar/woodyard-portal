import { Search, X } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { Input } from '../../ui';
import IconButton from './icon_button';

/** The one search field, the same on a page and in a pop-up: a white pill with a thin edge, and an X once something is typed. */
export default function SearchField({ label, placeholder, value, onText, autoFocus }: { /** What a screen reader says; "Search" by default. */ label?: string; placeholder: string; value: string; onText: (text: string) => void; autoFocus?: boolean }) {
  const { t } = useLanguage();
  return <Input type="search" icon={Search} aria-label={label ?? t('Search')} placeholder={placeholder} value={value} autoFocus={autoFocus} autoComplete="off" onChange={(event) => onText(event.target.value)}
    className="rounded-pill! text-[0.9375rem]"
    rightElement={value ? <IconButton icon={X} look="plain" className="-me-2 text-muted" label={t('Clear search')} onClick={(event) => { onText(''); event.currentTarget.parentElement?.parentElement?.querySelector('input')?.focus(); }} /> : undefined} />;
}
