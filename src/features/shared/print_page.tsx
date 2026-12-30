import { useEffect, useState, type ReactNode } from 'react';
import type { PrintReport, PrintWords } from '../../data/print';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import Loading from './loading';
import Page from './page';
import { Notice, Panel } from './parts';
import { Paper, printReport, type PrintBusiness } from './print_report';
import useSendPaper, { printBusiness, SendButton } from './send_paper';
import { PaperChoices, printWords, PrintNow, usePaperChoices } from './share_parts';
import { useWorkspace } from '../workspace/workspace';

/** A report as it will come out of the printer, beside its choices. Every change shows at once. */
export default function PrintPage({ title, subtitle, back, fileName, whatsapp, build, children }: { title: string; subtitle: string; back: string; fileName: string; /** The number of the person it is about. */ whatsapp?: string | null; build: (words: PrintWords) => PrintReport | Promise<PrintReport>; children: ReactNode }) {
  const { t } = useLanguage();
  const { business, base } = useWorkspace();
  const choices = usePaperChoices();
  const { look, language } = choices;
  const [made, setMade] = useState<{ report: PrintReport; business: PrintBusiness }>();
  const [failed, setFailed] = useState(false);
  const printing = useSave();
  const { form, send } = useSendPaper();
  useEffect(() => {
    let active = true;
    void Promise.all([printWords(language).then(build), printBusiness(business, base)])
      .then(([report, owner]) => { if (active) { setMade({ report, business: owner }); setFailed(false); } }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [build, language, business, base]);
  return <Page title={title} subtitle={subtitle} back={back}>
    <div className="grid items-start gap-5 *:min-w-0">
      <Panel className="space-y-4">
        {children}
        <div className="pb-1"><PaperChoices {...choices} /></div>
        <SendButton form={form} whatsapp={whatsapp} off={!made} onClick={() => made && void send(() => made.report, { ...choices, fileName, whatsapp })} />
        <PrintNow form={printing} off={!made} onClick={() => made && void printing.save(() => printReport(made.report, made.business, look, fileName))} />
      </Panel>
      <section aria-label={t('Preview')} className="overflow-x-auto pb-6">
        {failed && !made ? <Notice tone="bad">{t('Could not load. Check the internet and try again.')}</Notice> : !made ? <Loading shape="sums" />
          : <div className={`mx-auto overflow-hidden rounded-[0.75rem] paper-sheet shadow-lg ${look === 'Phone page' ? 'w-[360px] max-w-full' : 'w-[34rem] max-w-full p-8 p-4'}`}><Paper {...made} look={look} /></div>}
      </section>
    </div>
  </Page>;
}
