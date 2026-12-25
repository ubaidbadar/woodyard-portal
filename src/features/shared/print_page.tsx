import { useEffect, useState, type ReactNode } from 'react';
import { MessageCircle } from 'lucide-react';
import type { PrintReport, PrintWords } from '../../data/print';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import Loading from './loading';
import Page from './page';
import { Notice, Panel, SaveButton, SaveError } from './parts';
import { Paper, printReport, reportFile, type PrintBusiness } from './print_report';
import { sendPdf } from './send_file';
import { PaperChoices, printBusiness, printWords, PrintNow, usePaperChoices } from './share_parts';
import { useWorkspace } from '../workspace/workspace';

/** A report as it will come out of the printer, beside its choices. Every change shows at once. */
export default function PrintPage({ title, subtitle, back, fileName, whatsapp, build, children }: { title: string; subtitle: string; back: string; fileName: string; /** The number of the person it is about: sending it to their chat comes first. */ whatsapp?: string | null; build: (words: PrintWords) => PrintReport | Promise<PrintReport>; children: ReactNode }) {
  const { t } = useLanguage();
  const { business, base } = useWorkspace();
  const choices = usePaperChoices('Phone page');
  const { look, language } = choices;
  const [made, setMade] = useState<{ report: PrintReport; business: PrintBusiness }>();
  const [failed, setFailed] = useState(false);
  const saving = useSave();
  const sending = useSave();
  const { save } = saving;
  useEffect(() => {
    let active = true;
    void Promise.all([printWords(language).then(build), printBusiness(business, base)])
      .then(([report, owner]) => { if (active) { setMade({ report, business: owner }); setFailed(false); } }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [build, language, business, base]);
  return <Page title={title} subtitle={subtitle} back={back}>
    <div className="grid items-start gap-5 *:min-w-0">
      <Panel><div className="space-y-4">
        {children}
        <div className="pb-2.5"><PaperChoices {...choices} /></div>
        {whatsapp && <SaveButton form={sending} type="button" className="btn btn-primary btn-large" off={!made} onClick={() => made && void sending.save(async () => { await sendPdf(await reportFile(made.report, made.business, fileName), whatsapp, t); })}><MessageCircle aria-hidden="true" />{t(sending.busy ? 'Preparing PDF…' : 'Send on WhatsApp')}</SaveButton>}
        <SaveError form={sending} />
        <PrintNow second={Boolean(whatsapp)} form={saving} off={!made} onClick={() => made && void save(() => printReport(made.report, made.business, look, fileName))} />
      </div></Panel>
      <section aria-label={t('Preview')} className="overflow-x-auto pb-6">
        {failed && !made ? <Notice tone="bad">{t('Could not load. Check the internet and try again.')}</Notice> : !made ? <Loading shape="table" />
          : <div className={`mx-auto overflow-hidden rounded-[0.75rem] paper-sheet shadow-lg ${look === 'Phone page' ? 'w-[360px] max-w-full' : 'w-[34rem] max-w-full p-8 p-4'}`}><Paper {...made} look={look} /></div>}
      </section>
    </div>
  </Page>;
}
