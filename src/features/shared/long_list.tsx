import { useState, type ReactNode } from 'react';
import { useLanguage } from '../../i18n/language';

interface LongListProps<T> { items: T[]; /** How many show at first. */ first?: number; children: (item: T) => ReactNode }

/** Only the first lines of a list, and a button for more: nobody waits for hundreds that are not looked at. A new `key` starts it again. */
export default function LongList<T>({ items, first = 30, children }: LongListProps<T>) {
  const { t } = useLanguage();
  const [shown, setShown] = useState(first);
  return <>
    {items.slice(0, shown).map(children)}
    {items.length > shown && <button type="button" className="btn btn-ghost my-1.5 w-full" onClick={() => setShown(shown + 50)}>{t('Show more')}</button>}
  </>;
}
