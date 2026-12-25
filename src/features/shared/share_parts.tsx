import { useState } from 'react';
import { RowText, SaveButton, SaveError } from './basics';
import { FileText, Share2 } from 'lucide-react';
import type { Business } from '../../data/model';
import { photoUrl } from '../../data/photos';
import type { PrintReport, PrintWords } from '../../data/print';
import type { Period } from '../../data/reports';
import { today } from '../../data/format';
import useSave, { type Save } from '../../hooks/useSave';
import { loadUrdu, useLanguage } from '../../i18n/language';
import { Checkbox, Chips } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import { DateField, Group } from './fields';
import { sendPdf } from './send_file';
import { printReport, reportFile, type PrintBusiness, type PrintLook } from './print_report';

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
  const line = (label: string, hint: string) => <RowText title={t(label)} detail={t(hint)} />;
  return <Group label={t('Include')}><div className="space-y-3">
    <Checkbox label={line(always[0], 'Always included')} checked disabled readOnly />
    {ticks.map((tick) => <Checkbox key={tick.key} label={line(tick.label, tick.hint)} checked={tick.on} onChange={() => onToggle(tick.key)} />)}
  </div></Group>;
}

type Language = 'en' | 'ur';
export const printWords = async (language: Language): Promise<PrintWords> => (language === 'ur' ? { ...await loadUrdu(), ...(await import('../../i18n/urdu_print.json')).default } : null);
export const printBusiness = async (b: Business, base: string): Promise<PrintBusiness> => ({ name: b.name, phone: b.phone, address: b.officeAddress, logo: b.logoPhotoId ? await photoUrl(base, b.logoPhotoId) : null });

export function usePaperChoices(start: PrintLook) {
  const { urdu } = useLanguage();
  const [look, setLook] = useState<PrintLook>(start);
  const [language, setLanguage] = useState<Language>(urdu ? 'ur' : 'en');
  return { look, setLook, language, setLanguage };
}

export function PaperChoices({ look, setLook, language, setLanguage }: ReturnType<typeof usePaperChoices>) {
  const { t } = useLanguage();
  return <div className="flex flex-wrap gap-4">
    <Group label={t('Look')}><Chips label={t('Look')} options={[['Statement', t('Statement')], ['Phone page', t('Phone page')]] as const} value={look} onChange={setLook} /></Group>
    <Group label={t('Language')}><Chips label={t('Language')} options={[['en', 'English'], ['ur', 'اردو']] as const} value={language} onChange={setLanguage} /></Group>
  </div>;
}

/** Opens the browser's print window, where "Save as PDF" is one of the printers. */
export function PrintNow({ form, off, second, onClick }: { form: Save; off?: boolean; /** Another button is the main one. */ second?: boolean; onClick: () => void }) {
  const { t } = useLanguage();
  return <div className="space-y-2">
    <SaveButton form={form} type="button" className={`btn btn-large ${second ? 'btn-outline' : 'btn-primary'}`} off={off} onClick={onClick}><FileText aria-hidden="true" />{t('Print or save PDF')}</SaveButton>
    <p className="text-center text-[0.8125rem] text-muted">{t('For a PDF, choose "Save as PDF" in the print window.')}</p>
  </div>;
}

/** Look, language and the buttons, for a report inside a pop-up. With `send` the file itself comes first: the share menu of a phone, a download on a computer. */
export function PrintButton({ build, fileName, start = 'Statement', send = false }: { send?: boolean; build: (words: PrintWords) => PrintReport | Promise<PrintReport>; fileName: string; start?: PrintLook }) {
  const { business, base } = useWorkspace();
  const choices = usePaperChoices(start);
  const saving = useSave();
  const sending = useSave();
  const { save } = saving;
  const { t } = useLanguage();
  const make = async () => [await build(await printWords(choices.language)), await printBusiness(business, base)] as const;
  return <div className="space-y-4">
    <PaperChoices {...choices} />
    {send && <SaveButton form={sending} type="button" className="btn btn-primary btn-large" onClick={() => void sending.save(async () => { const [report, owner] = await make(); await sendPdf(await reportFile(report, owner, fileName), null, t); })}><Share2 aria-hidden="true" />{t(sending.busy ? 'Preparing PDF…' : 'Share PDF')}</SaveButton>}
    <SaveError form={sending} />
    <PrintNow second={send} form={saving} onClick={() => void save(async () => { const [report, owner] = await make(); await printReport(report, owner, choices.look, fileName); })} />
  </div>;
}

export const monthStart = () => today().slice(0, 8) + '01';
