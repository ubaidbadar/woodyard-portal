import type { ReactNode } from 'react';
import { ChevronLeft, Truck, Warehouse } from 'lucide-react';
import { munn, num, rs } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import useBack from '../../hooks/useBack';
import { useLanguage } from '../../i18n/language';
import Brand from '../shared/brand';
import LanguageTabs from '../shared/language_tabs';
import ThemeButton from '../shared/theme_button';
import { Bar } from '../shared/basics';

interface AuthFrameProps {
  title: string;
  hint?: string;
  /** Where the round arrow goes; a function for steps of one page. */
  back?: string | (() => void);
  /** Logo and name on top; the business's own once it has one. */
  mark?: ReactNode;
  /** Beside the language, such as "Log out". */
  action?: ReactNode;
  /** The words on the green side. */
  promise?: [title: string, text: string];
  children: ReactNode;
}

const PROMISE: [string, string] = ['Your sawdust stock and money, in one place.', 'Stock in every warehouse, advances to workshops, trucks sold and who owes what.'];

/**
 * One frame for everything before the app: login, account, choosing a business and the setup.
 * Green side beside the form on a computer, above it on a tablet, and a short green top on a phone.
 */
export default function AuthFrame({ title, hint, back, mark = <Brand />, action, promise = PROMISE, children }: AuthFrameProps) {
  const { t } = useLanguage();
  const goBack = useBack(typeof back === 'string' ? back : true);
  const arrow = back && <button type="button" className="btn btn-outline btn-icon size-11 min-h-0 shrink-0 bg-surface" aria-label={t('Back')}
    onClick={() => (typeof back === 'string' ? goBack() : back())}><ChevronLeft aria-hidden="true" className="flip" /></button>;
  return <div className="flex min-h-dvh flex-col bg-surface tab:gap-4 tab:p-4 desk:flex-row">
    <div className="banner relative overflow-hidden rounded-none px-5 pt-4 pb-11 tab:hidden">
      <Rings />
      <div className="relative flex items-center justify-between gap-2">{mark}<LanguageTabs /></div>
      {!back && <><p className="relative mt-4 max-w-75 text-2xl leading-tight font-extrabold rtl:leading-relaxed">{t(promise[0])}</p>
        <Sample className="relative mt-4 flex items-center gap-3 px-3.5 py-3">
          <span className="icon-tile"><Warehouse aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs text-muted">{t('Total sawdust in stock')}</span><b className="text-xl">{num(2450)} {t('munn')}</b></span>
          <span className="rounded-pill bg-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-accent">3 {t('warehouses')}</span>
        </Sample></>}
    </div>

    <header className="hidden items-center justify-between gap-3 px-2 py-1 text-ink tab:flex desk:hidden">{mark}<span className="flex items-center gap-2">{action}<LanguageTabs /><ThemeButton /></span></header>

    <aside className="banner relative hidden overflow-hidden rounded-panel tab:flex tab:flex-col tab:gap-6 tab:px-10 tab:py-8 desk:order-last desk:flex-1 desk:justify-center desk:gap-8 desk:px-16 desk:py-12">
      <Rings />
      <div className="relative">
        <p className="max-w-120 text-3xl leading-[1.14] font-extrabold tracking-tight desk:text-[2.5rem] rtl:leading-relaxed">{t(promise[0])}</p>
        <p className="mt-3 max-w-110 leading-relaxed text-on-accent/90">{t(promise[1])}</p>
      </div>
      <Examples />
    </aside>

    <main className="relative -mt-6 flex flex-1 flex-col rounded-t-panel bg-surface px-5 pt-5.5 pb-6 text-ink tab:mt-0 tab:items-center tab:rounded-none tab:px-4 tab:py-3 desk:w-150 desk:flex-none desk:gap-4 desk:px-10 desk:py-4">
      <div className="hidden items-center justify-between gap-3 self-stretch desk:flex">{mark}<span className="flex items-center gap-2">{action}<LanguageTabs /><ThemeButton /></span></div>
      <div className="flex w-full flex-1 items-start justify-center tab:items-center">
        <div className="view w-full tab:max-w-100">
          <div className="flex items-start gap-2.5 tab:flex-col tab:gap-4.5">
            {arrow}
            <div className="min-w-0 flex-1">
              <h1 className={`text-[1.625rem] leading-tight tab:text-[2.125rem] rtl:leading-relaxed ${back ? 'mt-1.5 tab:mt-0' : ''}`}>{title}</h1>
              {hint && <p className="mt-2 text-[0.9375rem] leading-normal text-muted">{hint}</p>}
            </div>
            {action && <span className="flex shrink-0 items-center gap-1 tab:hidden">{action}</span>}
          </div>
          {children}
        </div>
      </div>
      <p className="mt-8 hidden text-center text-[0.8125rem] text-muted tab:block desk:mt-0">{t('Works without internet')} · {t('Same records as your phone')}</p>
    </main>
  </div>;
}

/** Rings of a cut log, half outside the corner. */
function Rings() {
  return <svg aria-hidden="true" viewBox="0 0 600 600" className="pointer-events-none absolute -end-40 -top-40 size-110 fill-none stroke-on-accent/8 stroke-[22] tab:-end-65 tab:-top-65 tab:size-170">
    {[70, 135, 200, 265].map((r) => <circle key={r} cx="300" cy="300" r={r} />)}
    <circle cx="300" cy="300" r="22" className="fill-on-accent/10 stroke-none" />
  </svg>;
}

const Sample = ({ className = '', children }: { className?: string; children: ReactNode }) =>
  <div data-on-white className={`rounded-card bg-surface text-ink shadow-lg ${className}`}>{children}</div>;

const places = [['Lahore', 1200], ['Faisalabad', 850], ['Gujranwala', 400]] as const;

/** What the app looks like with a few records in it. */
function Examples() {
  const { t } = useLanguage();
  const small = (label: string, value: string, tone = '') => <Sample className="min-w-0 flex-1 px-4.5 py-4">
    <p className="text-xs text-muted">{t(label)}</p><p className={`amount text-start text-xl font-extrabold ${tone}`}>{value}</p>
  </Sample>;
  return <div aria-hidden="true" className="relative grid grid-cols-[1.1fr_1fr] items-start gap-3 desk:flex desk:max-w-115 desk:flex-col desk:items-stretch">
    <Sample className="px-4.5 py-4">
      <p className="text-[0.8125rem] text-muted">{t('Total sawdust in stock')}</p>
      <p className="text-[2rem] leading-snug font-extrabold tracking-tight">{munn(2450 * KG_PER_MUNN)} <span className="text-sm font-semibold tracking-normal text-muted">{t('munn')}</span></p>
      <div className="mt-2 space-y-2">{places.map(([city, stock]) => <div key={city} className="grid grid-cols-[5.5rem_1fr_2.75rem] items-center gap-2.5 text-[0.8125rem]">
        <span className="text-muted">{city}</span><Bar part={stock / 1200} /><b className="text-end">{num(stock)}</b>
      </div>)}</div>
    </Sample>
    <div className="flex flex-col gap-3 desk:ms-10 desk:flex-row">{small('To take from buyers', rs(642000), 'good')}{small('Advance given', rs(324500))}</div>
    <Sample className="hidden items-center gap-3 px-4.5 py-3.5 desk:me-10 desk:flex">
      <span className="icon-tile"><Truck aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><b className="block text-sm">{t('Truck')} LES-4521</b><span className="sub">300 {t('munn')} · {t('on road')}</span></span>
      <span className="amount good">+{rs(156000)}</span>
    </Sample>
  </div>;
}
