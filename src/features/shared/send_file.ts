import { rs, munn, fullDay } from '../../data/format';
import type { Entry } from '../../data/model';
import { download } from '../../data/xlsx';
import { toast } from '../../ui';

/** A phone's own share menu takes files straight into WhatsApp. A computer's does not know WhatsApp's chats. */
const canShare = (files: File[]) => window.matchMedia('(pointer: coarse)').matches && Boolean(navigator.canShare?.({ files }));

/**
 * Sends files to someone. 'shared': the phone's share menu took them. 'chat': they are downloaded and their WhatsApp chat is open beside it,
 * because no web page may put a file into a chat by itself. 'saved': only downloaded, without a number. 'again': the browser wants one more tap.
 */
async function handOver(files: File[], whatsapp: string | null): Promise<'shared' | 'chat' | 'saved' | 'again'> {
  if (canShare(files)) {
    try { await navigator.share({ files }); } catch (error) {
      // Making the file took longer than the browser remembers the tap.
      if (error instanceof DOMException && error.name === 'NotAllowedError') return 'again';
      // Closing the share menu is not a mistake.
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
    }
    return 'shared';
  }
  files.forEach((file) => download(file, file.name));
  if (!whatsapp) return 'saved';
  window.open(`https://wa.me/${whatsapp}`, '_blank', 'noopener');
  return 'chat';
}

/** The same, and says what happened. True when one more tap is needed. */
export async function sendFiles(files: File[], whatsapp: string | null, t: (text: string) => string) {
  const how = await handOver(files, whatsapp);
  if (how === 'again') toast.info(t('It is ready. Tap once more to send it.'));
  if (how === 'chat') toast.success(t('It is downloaded. Drop it into the chat that opened.'));
  if (how === 'saved') toast.success(t('It is downloaded.'));
  return how === 'again';
}

/** An entry in a few words, for WhatsApp. */
export const entryWords = (e: Entry) => [e.title, e.detail, e.weightKg !== 0 && `${munn(Math.abs(e.weightKg))} munn`, e.amount !== 0 && rs(e.amount), fullDay(e.day), 'WoodYard'].filter(Boolean).join('\n');
