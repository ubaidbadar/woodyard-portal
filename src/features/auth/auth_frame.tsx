import type { ReactNode } from 'react';
import { useLanguage } from '../../i18n/language';
import Brand from '../shared/brand';
import LanguageTabs from '../shared/language_tabs';

/** Green side with the promise, form on the right; on a phone the green part sits on top. */
export default function AuthFrame({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return <main className="min-h-dvh tab:grid tab:grid-cols-[1.05fr_1fr]">
    <aside className="banner flex flex-col gap-6 rounded-t-none px-5 pt-6 pb-8 tab:justify-between tab:rounded-none tab:p-10 desk:p-14">
      <Brand />
      <div className="max-w-md">
        <p className="text-2xl leading-tight font-extrabold tracking-tight tab:text-4xl desk:text-5xl rtl:leading-relaxed">{t('Your sawdust stock and money, in one place.')}</p>
        <p className="mt-4 hidden leading-relaxed text-on-accent/90 tab:block">{t('Stock in every warehouse, advances to workshops, trucks sold and who owes what. The same data as your phone.')}</p>
      </div>
      <p className="hidden text-sm tab:block">{t('Staff log in here too.')}</p>
    </aside>
    <div className="flex flex-col px-5 py-6 tab:p-8">
      <div className="order-last mt-8 self-center tab:order-first tab:mt-0 tab:self-end"><LanguageTabs /></div>
      <div className="view mx-auto w-full max-w-md tab:my-auto">{children}</div>
    </div>
  </main>;
}
