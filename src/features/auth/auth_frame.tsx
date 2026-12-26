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
 * A phone shows it as the app does: a short green top and the form. A wide window has the form on the left, where the app will be, and the green side beside it.
 */
export default function AuthFrame({ title, hint, back, mark: own, action, promise = PROMISE, children }: AuthFrameProps) {
  const { t } = useLanguage();
  const mark = own === undefined ? <Brand /> : own;
  const goBack = useBack(typeof back === 'string' ? back : true);
  const arrow = back && <button type="button" className="btn btn-outline btn-icon size-11 min-h-0 shrink-0 bg-surface" aria-label={t('Back')}
    onClick={() => (typeof back === 'string' ? goBack() : back())}><ChevronLeft aria-hidden="true" className="flip" /></button>;
  return <div className="flex min-h-dvh flex-col bg-surface wide:gap-4 wide:p-4 wide:flex-row">
    <div className="banner relative overflow-hidden rounded-none px-5 pt-4 pb-11 wide:hidden">
      <Rings />
      <div className="relative flex items-center justify-between gap-2">{mark}<LanguageTabs /></div>
      {!back && <><p className="relative mt-4 max-w-75 text-2xl leading-tight font-extrabold rtl:leading-relaxed">{t(promise[0])}</p>
        <Sample className="relative mt-4 flex items-center gap-3 px-3.5 py-3">
          <span className="icon-tile"><Warehouse aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs text-muted">{t('Total sawdust in stock')}</span><b className="text-xl">{num(2450)} {t('munn')}</b></span>
          <span className="rounded-pill bg-soft px-2.5 py-1 text-xs font-bold whitespace-nowrap text-accent">3 {t('warehouses')}</span>
        </Sample></>}
    </div>


    <aside className="banner relative hidden overflow-hidden rounded-panel wide:order-last wide:flex wide:flex-col wide:flex-1 wide:justify-center wide:gap-8 wide:px-16 wide:py-12">
      <Rings />
      <div className="relative">
        <p className="max-w-120 text-3xl leading-[1.14] font-extrabold tracking-tight wide:text-[2.5rem] rtl:leading-relaxed">{t(promise[0])}</p>
        <p className="mt-3 max-w-110 leading-relaxed text-on-accent/90">{t(promise[1])}</p>
      </div>
      <Examples />
    </aside>

    <main className="relative -mt-6 flex flex-1 flex-col rounded-t-panel bg-surface px-5 pt-5.5 pb-6 text-ink wide:mt-0 wide:items-center wide:rounded-none wide:w-120 wide:flex-none wide:gap-4 wide:px-10 wide:py-4">
      <div className="hidden items-center justify-between gap-3 self-stretch wide:flex">{mark}<span className="flex items-center gap-2">{action}<LanguageTabs /><ThemeButton /></span></div>
      <div className="flex w-full flex-1 items-start justify-center wide:items-center">
        <div className="view w-full wide:max-w-100">
          <div className="flex items-start gap-2.5 wide:flex-col wide:gap-4.5">
            {arrow}
            <div className="min-w-0 flex-1">
              <h1 className={`text-[1.625rem] leading-tight wide:text-[2.125rem] rtl:leading-relaxed ${back ? 'mt-1.5 wide:mt-0' : ''}`}>{title}</h1>
              {hint && <p className="mt-2 text-[0.9375rem] leading-normal text-muted">{hint}</p>}
            </div>
            {action && <span className="flex shrink-0 items-center gap-1 wide:hidden">{action}</span>}
          </div>
          {children}
        </div>
      </div>
      <p className="mt-8 hidden text-center text-[0.8125rem] text-muted wide:block wide:mt-0">{t('Works without internet')} · {t('Same records as your phone')}</p>
    </main>
  </div>;
}

/** Rings of a cut log, half outside the corner. */
function Rings() {
  return <svg aria-hidden="true" viewBox="0 0 600 600" className="pointer-events-none absolute -end-40 -top-40 size-110 fill-none stroke-on-accent/8 stroke-[22] wide:-end-65 wide:-top-65 wide:size-170">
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
  return <div aria-hidden="true" className="relative grid grid-cols-[1.1fr_1fr] items-start gap-3 wide:flex wide:max-w-115 wide:flex-col wide:items-stretch">
    <Sample className="px-4.5 py-4">
      <p className="text-[0.8125rem] text-muted">{t('Total sawdust in stock')}</p>
      <p className="text-[2rem] leading-snug font-extrabold tracking-tight">{munn(2450 * KG_PER_MUNN)} <span className="text-sm font-semibold tracking-normal text-muted">{t('munn')}</span></p>
      <div className="mt-2 space-y-2">{places.map(([city, stock]) => <div key={city} className="grid grid-cols-[5.5rem_1fr_2.75rem] items-center gap-2.5 text-[0.8125rem]">
        <span className="text-muted">{city}</span><Bar part={stock / 1200} /><b className="text-end">{num(stock)}</b>
      </div>)}</div>
    </Sample>
    <div className="flex flex-col gap-3 wide:ms-10 wide:flex-row">{small('To take from buyers', rs(642000), 'good')}{small('Advance given', rs(324500))}</div>
    <Sample className="hidden items-center gap-3 px-4.5 py-3.5 wide:me-10 wide:flex">
      <span className="icon-tile"><Truck aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><b className="block text-sm">{t('Truck')} LES-4521</b><span className="sub">300 {t('munn')} · {t('on road')}</span></span>
      <span className="amount good">+{rs(156000)}</span>
    </Sample>
  </div>;
}
