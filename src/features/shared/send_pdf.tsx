import { useState, type ReactNode } from 'react';
import type { Person } from '../../data/model';
import type { PrintReport, PrintWords } from '../../data/print';
import { safeFileName, whatsappOf } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { useWorkspace } from '../workspace/workspace';
import { reportFile } from './print_report';
import { sendPdf } from './send_file';
import { printBusiness, printWords } from './share_parts';

/** Makes a person's PDF and sends it to their WhatsApp. `busy` and `error` are for the button that asked. */
export default function useSendPdf(build: (person: Person, words: PrintWords) => PrintReport | Promise<PrintReport>, name: string) {
  const { t, urdu } = useLanguage();
  const { business, base } = useWorkspace();
  const form = useSave();
  // Kept for a second tap, so it does not have to be made again.
  const [ready, setReady] = useState<{ id: string; file: File }>();
  const send = (person: Person) => form.save(async () => {
    const file = ready?.id === person.id ? ready.file
      : await reportFile(await build(person, await printWords(urdu ? 'ur' : 'en')), await printBusiness(business, base), safeFileName(`${person.names.en || person.name}-${name}`));
    setReady(await sendPdf(file, whatsappOf(person), t) ? { id: person.id, file } : undefined);
  });
  const label: ReactNode = t(form.busy ? 'Preparing PDF…' : 'Send PDF on WhatsApp');
  return { form, send, label };
}
