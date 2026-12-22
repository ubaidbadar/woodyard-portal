import { useState, type ReactNode } from 'react';
import { FileText, MessageCircle } from 'lucide-react';
import { photoUrl } from '../../data/photos';
import type { PrintReport, PrintWords } from '../../data/print';
import type { Period } from '../../data/reports';
import { today } from '../../data/format';
import useSave from '../../hooks/useSave';
import { loadUrdu, useLanguage } from '../../i18n/language';
import { Checkbox, Chips } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import { DateField, Group } from './fields';
import { Notice } from './parts';
import { printReport, type PrintLook } from './print_report';

/** Quick ranges, then two dates when "Pick dates" is chosen. */
export function PeriodPicker({ options, period, from, to, onChange }: { options: Period[]; period: Period; from: string; to: string; onChange: (period: Period, from: string, to: string) => void }) {
  const { t } = useLanguage();
  return <div className="space-y-3">
    <Chips label={t('Period')} options={[...options, 'Pick dates' as const].map((p) => [p, t(p)] as const)} value={period} onChange={(next) => onChange(next, from, to)} />
    {period === 'Pick dates' && <div className="grid max-w-md grid-cols-2 gap-3">
      <DateField label={t('From')} value={from} onText={(day) => day && onChange(period, day, to)} />
      <DateField label={t('To')} value={to} onText={(day) => day && onChange(period, from, day)} />
    </div>}
  </div>;
}

export interface Tick { key: string; label: string; hint: string; on: boolean }
export function Ticks({ always, ticks, onToggle }: { always: [label: string]; ticks: Tick[]; onToggle: (key: string) => void }) {
  const { t } = useLanguage();
  const line = (label: string, hint: string) => <><span className="block font-semibold text-ink">{t(label)}</span><span className="sub">{t(hint)}</span></>;
  return <Group label={t('Include')}><div className="space-y-3">
    <Checkbox label={line(always[0], 'Always included')} checked disabled readOnly />
    {ticks.map((tick) => <Checkbox key={tick.key} label={line(tick.label, tick.hint)} checked={tick.on} onChange={() => onToggle(tick.key)} />)}
  </div></Group>;
}

/** Look, language and the button that opens the print window ("Save as PDF" is in it). */
export function PrintButton({ build, fileName, start = 'Statement', children }: { build: (words: PrintWords) => PrintReport | Promise<PrintReport>; fileName: string; start?: PrintLook; children?: ReactNode }) {
  const { t, urdu } = useLanguage();
  const { business, base } = useWorkspace();
  const [look, setLook] = useState<PrintLook>(start);
  const [language, setLanguage] = useState<'en' | 'ur'>(urdu ? 'ur' : 'en');
  const { busy, error, save } = useSave();
  const make = () => save(async () => {
    const words = language === 'ur' ? { ...await loadUrdu(), ...(await import('../../i18n/urdu_print.json')).default } : null;
    const logo = business.logoPhotoId ? await photoUrl(base, business.logoPhotoId) : null;
    await printReport(await build(words), { name: business.name, phone: business.phone, address: business.officeAddress, logo }, look, fileName);
  });
  return <div className="space-y-4">
    {children}
    <div className="grid gap-4 tab:grid-cols-2">
      <Group label={t('Look')}><Chips label={t('Look')} options={[['Statement', t('Statement')], ['Phone page', t('Phone page')]] as const} value={look} onChange={setLook} /></Group>
      <Group label={t('Language')}><Chips label={t('Language')} options={[['en', 'English'], ['ur', 'اردو']] as const} value={language} onChange={setLanguage} /></Group>
    </div>
    {error && <Notice tone="bad">{error}</Notice>}
    <button type="button" className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={make}><FileText aria-hidden="true" />{t('Print or save PDF')}</button>
  </div>;
}

export function WhatsAppText({ text }: { text: string }) {
  const { t } = useLanguage();
  return <div className="space-y-3">
    <Group label={t('Preview')}><p className="max-h-72 overflow-y-auto rounded-control bg-canvas p-3 text-sm whitespace-pre-wrap" dir="ltr">{text}</p></Group>
    <a className="btn btn-primary w-full" href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />{t('Share on WhatsApp')}</a>
  </div>;
}

export const monthStart = () => today().slice(0, 8) + '01';
