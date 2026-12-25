import { Search, X } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { Input } from '../../ui';

/** The one search field, the same on a page and in a pop-up: a white pill with a thin edge, and an X once something is typed. */
export default function SearchField({ label, placeholder, value, onText, autoFocus }: { /** What a screen reader says; "Search" by default. */ label?: string; placeholder: string; value: string; onText: (text: string) => void; autoFocus?: boolean }) {
  const { t } = useLanguage();
  return <Input type="search" icon={Search} aria-label={label ?? t('Search')} placeholder={placeholder} value={value} autoFocus={autoFocus} autoComplete="off" onChange={(event) => onText(event.target.value)}
    className="rounded-pill! text-[0.9375rem]"
    rightElement={value ? <button type="button" className="btn btn-icon -me-2 text-muted" aria-label={t('Clear search')} title={t('Clear search')} onClick={(event) => { onText(''); event.currentTarget.parentElement?.parentElement?.querySelector('input')?.focus(); }}><X aria-hidden="true" /></button> : undefined} />;
}
