import { useState } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { parseISO } from 'date-fns';
import { between, daysLabel, sameDays, usualDays, type Days, type Usual } from '../../data/days';
import { toDay, today } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { Modal, SegmentedControl } from '../../ui';
import Calendar from '../../ui/calendar';
import { pickTextClasses } from '../../utils/styles';
import ChooseBox from './choose_box';

interface DaysProps {
  days: Days;
  onPick: (days: Days) => void;
  /** Also offers every day there is. */
  all?: boolean;
  /** Days with stock get a dot. */
  marked?: ReadonlySet<string>;
  /** What the button says about the days chosen so far. */
  button?: (days: Days) => string;
}

/** The one way to choose days: the usual ones in one line, or one day, or a first and last day on the calendar. */
function DaysSheet({ component, ...props }: DaysProps & { component: OverlayTrigger }) {
  const { t } = useLanguage();
  return <Modal title={t('Choose dates')} component={component}>{(close) => <Choose {...props} close={close} />}</Modal>;
}

/** Nothing changes on the page until the button. */
function Choose({ days, onPick, all, marked, button, close }: DaysProps & { close: () => void }) {
  const { t } = useLanguage();
  const [chosen, setChosen] = useState(days);
  // The first day is chosen; the next one is the other end.
  const [half, setHalf] = useState(false);
  // A tab also turns the calendar to its month.
  const [turned, setTurned] = useState(0);
  const now = today();
  const usual = usualDays(now);
  const names = (Object.keys(usual) as Usual[]).filter((name) => all || name !== 'All');
  const pick = (day: string) => { setChosen(half ? between(chosen.from, day) : between(day, day)); setHalf(!half); };
  return <div>
    <SegmentedControl<Usual | ''> fit tone="inset" aria-label={t('Period')} options={names.map((name) => [name, t(name)] as const)} value={names.find((name) => sameDays(usual[name], chosen)) ?? ''}
      onChange={(name) => { if (name) setChosen(usual[name]); setHalf(false); setTurned(turned + 1); }} />
    <Calendar key={turned} bare className="mt-3" range={{ from: parseISO(chosen.from), to: parseISO(chosen.to) }} marked={marked} disablePast={false} max={parseISO(now)} onSelect={(date) => pick(toDay(date))} />
    <p className="mt-2 text-[0.8125rem] text-muted">{t(marked?.size ? 'Tap one day, or a first and last day. Dots show stock.' : 'Tap one day, or a first and last day.')}</p>
    <button type="button" className="btn btn-primary btn-large" onClick={() => { onPick(chosen); close(); }}>{button ? button(chosen) : t('Show')}</button>
  </div>;
}

/** Plain words on a page's top line: "December". */
export function DaysText(props: DaysProps) {
  const { t } = useLanguage();
  const label = daysLabel(props.days, today(), t);
  return <DaysSheet {...props} component={({ open }) => <button type="button" className={`${pickTextClasses} me-1`} aria-label={`${t('Dates')}: ${label}`} onClick={open}><bdi>{label}</bdi><ChevronDown className="text-muted" aria-hidden="true" /></button>} />;
}

/** A box in a form. */
export function DaysField({ label, ...props }: DaysProps & { label: string }) {
  const { t } = useLanguage();
  return <DaysSheet {...props} component={({ open }) => <ChooseBox label={label} icon={CalendarDays} text={daysLabel(props.days, today(), t)} onClick={open} />} />;
}
