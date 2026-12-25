import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import Page from '../shared/page';

/** One setting: its title, and what can be added as a small "+" at the end of the top line. */
export default function SettingsFrame({ title, subtitle, back = '/settings', action, children }: { title: string; subtitle?: string; back?: string; action?: ReactNode; children: ReactNode }) {
  return <Page title={title} subtitle={subtitle} back={back} actions={action}>{children}</Page>;
}

export function AddIcon({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="btn btn-icon head-icon" aria-label={label} title={label} onClick={onClick}><Plus aria-hidden="true" /></button>;
}
