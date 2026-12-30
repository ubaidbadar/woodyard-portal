import { useState } from 'react';
import { RowText, SaveButton } from './basics';
import { Printer } from 'lucide-react';
import type { PrintReport, PrintWords } from '../../data/print';
import useSave, { type Save } from '../../hooks/useSave';
import { loadUrdu, useLanguage } from '../../i18n/language';
import { Checkbox, Chips } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import { Group } from './fields';
import { printReport, type PrintLook, type SendAs } from './print_report';
import useSendPaper, { printBusiness, SendButton } from './send_paper';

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

/** Starts as a picture, which every phone can open (a long list as a PDF: it would be many pictures), in the page's language; but the person it is sent to may read the other one. */
export function usePaperChoices(start: PrintLook = 'Phone page', as: SendAs = 'Picture') {
  const { urdu } = useLanguage();
  const [sendAs, setSendAs] = useState<SendAs>(as);
  const [look, setLook] = useState<PrintLook>(start);
  const [language, setLanguage] = useState<Language>(urdu ? 'ur' : 'en');
  return { sendAs, setSendAs, look, setLook, language, setLanguage };
}

/** A receipt has `one` look. */
export function PaperChoices({ sendAs, setSendAs, look, setLook, language, setLanguage, one = false }: ReturnType<typeof usePaperChoices> & { one?: boolean }) {
  const { t } = useLanguage();
  return <div className="flex flex-wrap gap-4">
    <Group label={t('Send as')}><Chips label={t('Send as')} options={[['Picture', t('Picture')], ['PDF', t('PDF')]] as const} value={sendAs} onChange={setSendAs} /></Group>
    {!one && <Group label={t('Look')}><Chips label={t('Look')} options={[['Statement', t('Statement')], ['Phone page', t('Phone page')]] as const} value={look} onChange={setLook} /></Group>}
    <Group label={t('Language')}><Chips label={t('Language')} options={[['en', 'English'], ['ur', 'اردو']] as const} value={language} onChange={setLanguage} /></Group>
  </div>;
}

/** Opens the browser's print window, where "Save as PDF" is one of the printers. */
export function PrintNow({ form, off, onClick }: { form: Save; off?: boolean; onClick: () => void }) {
  const { t } = useLanguage();
  return <SaveButton form={form} className="btn btn-large btn-outline" off={off} onClick={onClick}><Printer aria-hidden="true" />{t('Print')}</SaveButton>;
}

/** The choices and the buttons, for a report inside a pop-up. */
export function PrintButton({ build, fileName, as }: { build: (words: PrintWords) => PrintReport | Promise<PrintReport>; fileName: string; as?: SendAs }) {
  const { business, base } = useWorkspace();
  const choices = usePaperChoices('Phone page', as);
  const printing = useSave();
  const { form, send } = useSendPaper();
  const make = async () => build(await printWords(choices.language));
  return <div className="space-y-4">
    <PaperChoices {...choices} />
    <SendButton form={form} onClick={() => void send(make, { ...choices, fileName })} />
    <PrintNow form={printing} onClick={() => void printing.save(async () => printReport(await make(), await printBusiness(business, base), choices.look, fileName))} />
  </div>;
}
