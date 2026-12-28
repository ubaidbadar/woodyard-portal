// Parts that need no open business, so the login pages load without the database.
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { CircleAlert, Info, WifiOff, type LucideIcon } from 'lucide-react';
import { numberText } from '../../data/format';
import type { Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Input, type InputProps } from '../../ui';

interface TextProps extends Omit<InputProps, 'value' | 'onChange'> { value: string; onText: (text: string) => void }

export const TextField = ({ onText, ...props }: TextProps) => <Input {...props} onChange={(event) => onText(event.target.value)} />;
/** Numbers are typed as text ("1,200" is fine) with the number keyboard on phones. A minus or a letter does not go in. */
export const NumberField = ({ onText, ...props }: TextProps) => <TextField inputMode="decimal" autoComplete="off" {...props} onText={(text) => { const number = numberText(text); if (number !== null) onText(number); }} />;
/** Rupees: "Rs" stands in the box, as in the app. */
export const MoneyField = (props: TextProps) => <NumberField lead="Rs" {...props} />;
/** Every phone number: the phone's number keys and the same example. */
export function PhoneField({ label, ...props }: TextProps) {
  const { t } = useLanguage();
  return <TextField type="tel" placeholder="0300 1234567" label={label ?? t('Phone')} {...props} />;
}

/** How much of the whole there is; `owed`: the rest of it is still to be paid. */
export function Bar({ part, owed }: { part: number; owed?: boolean }) {
  return <span className={owed ? 'bar bar-owed' : 'bar'} aria-hidden="true" style={{ '--part': `${Math.round(Math.min(1, Math.max(0, part)) * 100)}%` } as CSSProperties} />;
}

const noticeTones = {
  info: ['border-soft bg-tint text-body', 'text-accent', Info],
  bad: ['border-danger-200 bg-danger-50 text-body', 'text-danger-700', CircleAlert],
  wait: ['border-warning-200 bg-warning-50 text-body', 'text-warning-800', WifiOff],
} as const;
/** A message in the page: green to explain, red for a mistake, yellow for waiting. */
export function Notice({ title, icon, children, tone = 'info' }: { title?: string; icon?: LucideIcon; children?: ReactNode; tone?: keyof typeof noticeTones }) {
  const [box, strong, Default] = noticeTones[tone];
  const Icon = icon ?? Default;
  return <div role={tone === 'bad' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-[1rem] border px-4 py-3 text-sm ${box}`}>
    <Icon aria-hidden="true" className={`mt-0.5 ${strong}`} />
    <div className="min-w-0 flex-1">{title && <b className={`block ${strong}`}>{title}</b>}{children}</div>
  </div>;
}

/** What went wrong with a save, above its button. A mistake that shows under one of the `boxes` is not said twice. */
export function SaveError({ form, boxes = [] }: { form: Save; boxes?: string[] }) {
  return form.error && !boxes.some(form.errorOf) ? <Notice tone="bad" title={form.error} /> : null;
}

type SaveButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'form' | 'disabled'> & { form: Save; off?: boolean };
/** The button of a useSave: it waits while saving. `off` is any other reason not to press it. Without `onClick` it sends its form. */
export function SaveButton({ form, off = false, className = 'btn btn-primary btn-large', ...props }: SaveButtonProps) {
  return <button type={props.onClick ? 'button' : 'submit'} {...props} className={className} disabled={form.busy || off} aria-busy={form.busy} />;
}

/** The end of every small form: what went wrong, then its button. */
export const SaveEnd = ({ boxes, ...button }: SaveButtonProps & { boxes?: string[] }) => <><SaveError form={button.form} boxes={boxes} /><SaveButton {...button} /></>;

/** The rounded bar at the bottom of a form or of a person's page. */
export const BottomBar = ({ children }: { children: ReactNode }) => <div data-bar className="foot space-y-3 rounded-t-panel bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-sheet">{children}</div>;

/** A name with a smaller line under it: people, settings and records in every list. */
export function RowText({ title, detail, children }: { title: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  if (!detail && !children) return <span className="min-w-0 flex-1 font-semibold text-ink">{title}</span>;
  return <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{title}</span>{detail && <span className="sub">{detail}</span>}{children}</span>;
}
