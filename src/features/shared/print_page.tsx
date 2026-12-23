import { useEffect, useState, type ReactNode } from 'react';
import type { PrintReport, PrintWords } from '../../data/print';
import useBreakpoints from '../../hooks/useBreakpoints';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import Loading from './loading';
import Page from './page';
import { Notice, Panel } from './parts';
import { Paper, printReport, type PrintBusiness } from './print_report';
import { PaperChoices, printBusiness, printWords, PrintNow, usePaperChoices } from './share_parts';
import { useWorkspace } from '../workspace/workspace';

/** A report as it will come out of the printer, beside its choices. Every change shows at once. */
export default function PrintPage({ title, subtitle, back, fileName, build, children }: { title: string; subtitle: string; back: string; fileName: string; build: (words: PrintWords) => PrintReport | Promise<PrintReport>; children: ReactNode }) {
  const { t } = useLanguage();
  const { business, base } = useWorkspace();
  const choices = usePaperChoices(useBreakpoints().width < 700 ? 'Phone page' : 'Statement');
  const { look, language } = choices;
  const [made, setMade] = useState<{ report: PrintReport; business: PrintBusiness }>();
  const [failed, setFailed] = useState(false);
  const { busy, error, save } = useSave();
  useEffect(() => {
    let active = true;
    void Promise.all([printWords(language).then(build), printBusiness(business, base)])
      .then(([report, owner]) => { if (active) { setMade({ report, business: owner }); setFailed(false); } }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [build, language, business, base]);
  return <Page title={title} subtitle={subtitle} back={back} plain>
    <div className="grid items-start gap-5 *:min-w-0 desk:grid-cols-[22.5rem_minmax(0,1fr)]">
      <Panel><div className="space-y-4">
        {children}
        <PaperChoices {...choices} />
        {error && <Notice tone="bad">{error}</Notice>}
        <PrintNow busy={busy} disabled={!made} onClick={() => made && void save(() => printReport(made.report, made.business, look, fileName))} />
      </div></Panel>
      <section aria-label={t('Preview')} className="overflow-x-auto pb-6">
        {failed && !made ? <Notice tone="bad">{t('Could not load. Check the internet and try again.')}</Notice> : !made ? <Loading shape="table" />
          : <div className={`mx-auto overflow-hidden rounded-[0.75rem] paper-sheet shadow-lg ${look === 'Phone page' ? 'w-[360px] max-w-full' : 'w-[34rem] max-w-full p-8 max-tab:p-4'}`}><Paper {...made} look={look} /></div>}
      </section>
    </div>
  </Page>;
}
