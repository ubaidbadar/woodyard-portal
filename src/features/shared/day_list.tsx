import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { SearchX, type LucideIcon } from 'lucide-react';
import { between, inDays, monthOf, type Days } from '../../data/days';
import { isDay, today } from '../../data/format';
import { fold } from '../../data/names';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { useLanguage } from '../../i18n/language';
import { DaysText } from './days_sheet';
import Page from './page';
import type { Shape } from './loading';
import { Empty, QueryState } from './parts';

interface DayListProps<T> {
  title: string;
  back?: string;
  query: FirebaseQuery<unknown>;
  /** What stands there while it loads. */
  shape: Shape;
  /** Everything there is, newest first. */
  all: T[];
  /** What it is, for "Show 3 trucks". */
  one: string; many: string;
  /** What the search looks for, and whether `item` has it. */
  hint: string; has: (item: T, words: string) => boolean;
  /** The buttons on the top line, for what the list has on these days. */
  actions: (during: T[], days: Days) => ReactNode;
  icon: LucideIcon;
  /** When there is nothing at all, and nothing on these days. */
  none: [title: string, text: string]; noneNow: string;
  /** What was found: of the chosen days, or of all days for the typed `words`. `list` changes with them. */
  children: (found: T[], words: string, list: string) => ReactNode;
}

/**
 * The frame of Stock, Trucks and Expenses: a list of chosen days, with the days and a search at the top. The days are in the address,
 * so coming back keeps them. Until some are chosen: this month, or the newest that has any, so the page is not empty on the first of a month.
 */
export default function DayList<T extends { day: string }>({ title, back, query, shape, all, one, many, hint, has, actions, icon, none, noneNow, children }: DayListProps<T>) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [params, setParams] = useSearchParams();
  const words = fold(text);
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? ''];
  const days = isDay(from) && isDay(to) ? between(from, to) : monthOf(all[0]?.day ?? today(), today());
  const during = (chosen: Days) => all.filter((item) => inDays(item.day, chosen));
  const show = (chosen: Days) => { const count = during(chosen).length; return count ? `${t('Show')} ${count} ${t(count === 1 ? one : many)}` : t('Show'); };
  return <Page title={t(title)} back={back} search={{ text, onText: setText, placeholder: t(hint) }} actions={actions(during(days), days)}
    before={all.length > 0 && <DaysText all days={days} onPick={(next) => setParams({ from: next.from, to: next.to }, { replace: true })} marked={new Set(all.map((item) => item.day))} button={show} />}>
    <QueryState query={query} shape={shape}>{() => {
      if (!all.length) return <Empty icon={icon} title={t(none[0])} text={t(none[1])} />;
      const found = words ? all.filter((item) => has(item, words)) : during(days);
      if (found.length) return children(found, words, words || days.from + days.to);
      return words ? <Empty icon={SearchX} title={t('Nothing found')} text={t('Try another name.')} /> : <Empty icon={icon} title={t(noneNow)} text={t('Tap the date at the top to choose other days.')} />;
    }}</QueryState>
  </Page>;
}

/** Whether each row says its month: the day alone says enough while all are of the month on top. */
export const ofSeveralMonths = (list: { day: string }[]) => new Set(list.map((item) => item.day.slice(0, 7))).size > 1;
