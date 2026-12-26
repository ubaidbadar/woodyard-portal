import type { ReactNode } from 'react';
import Page from '../shared/page';

/** One setting: its title, and what can be added as a small "+" at the end of the top line. */
export default function SettingsFrame({ title, subtitle, back = '/settings', action, children }: { title: string; subtitle?: string; back?: string; action?: ReactNode; children: ReactNode }) {
  return <Page title={title} subtitle={subtitle} back={back} actions={action}>{children}</Page>;
}
