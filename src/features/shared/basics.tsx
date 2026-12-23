// Parts that need no open business, so the login pages load without the database.
import type { ReactNode } from 'react';
import { CircleAlert, Info, WifiOff, type LucideIcon } from 'lucide-react';
import { numberText } from '../../data/format';
import { Input, type InputProps } from '../../ui';

interface TextProps extends Omit<InputProps, 'value' | 'onChange'> { value: string; onText: (text: string) => void }

export const TextField = ({ onText, ...props }: TextProps) => <Input {...props} onChange={(event) => onText(event.target.value)} />;
/** Numbers are typed as text ("1,200" is fine) with the number keyboard on phones. A minus or a letter does not go in. */
export const NumberField = ({ onText, ...props }: TextProps) => <TextField inputMode="decimal" autoComplete="off" dir="ltr" {...props} onText={(text) => { const number = numberText(text); if (number !== null) onText(number); }} />;

export function Bar({ part }: { part: number }) {
  return <span className="bar" aria-hidden="true"><span style={{ width: `${Math.round(Math.min(1, Math.max(0, part)) * 100)}%` }} /></span>;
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
