import { useState } from 'react';
import { MessageCircle, Share2 } from 'lucide-react';
import type { Business } from '../../data/model';
import { photoUrl } from '../../data/photos';
import type { PrintReport } from '../../data/print';
import useSave, { type Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { useWorkspace } from '../workspace/workspace';
import { SaveButton, SaveError } from './basics';
import { reportFiles, type PrintBusiness, type PrintLook, type SendAs } from './print_report';
import { sendFiles } from './send_file';

export const printBusiness = async (b: Business, base: string): Promise<PrintBusiness> => ({ name: b.name, phone: b.phone, address: b.officeAddress, logo: b.logoPhotoId ? await photoUrl(base, b.logoPhotoId) : null });

interface How { look: PrintLook; sendAs: SendAs; fileName: string; /** With a number it goes to that chat. */ whatsapp?: string | null; onSent?: () => void }

/** Makes a paper as a picture or PDF and sends it. `form` is for the button that asked. */
export default function useSendPaper() {
  const { t } = useLanguage();
  const { business, base } = useWorkspace();
  const form = useSave();
  // Kept for a second tap, so it does not have to be made again.
  const [ready, setReady] = useState<{ key: string; files: File[] }>();
  const send = (build: () => PrintReport | Promise<PrintReport>, { look, sendAs, fileName, whatsapp = null, onSent }: How) => form.save(async () => {
    const report = await build();
    const key = JSON.stringify([report, look, sendAs]);
    const files = ready?.key === key ? ready.files : await reportFiles(report, await printBusiness(business, base), look, sendAs, fileName);
    const again = await sendFiles(files, whatsapp, t);
    setReady(again ? { key, files } : undefined);
    if (!again) onSent?.();
  });
  return { form, send };
}

/** "Send on WhatsApp" for someone with a number, else "Share". */
export function SendButton({ form, whatsapp, off, onClick }: { form: Save; whatsapp?: string | null; off?: boolean; onClick: () => void }) {
  const { t } = useLanguage();
  const Icon = whatsapp ? MessageCircle : Share2;
  return <>
    <SaveButton form={form} off={off} onClick={onClick}><Icon aria-hidden="true" />{t(form.busy ? 'Preparing…' : whatsapp ? 'Send on WhatsApp' : 'Share')}</SaveButton>
    <SaveError form={form} />
  </>;
}
