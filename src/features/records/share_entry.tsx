import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { MessageCircle, Share2 } from 'lucide-react';
import { db } from '../../config/firestore';
import { whatsappOf } from '../../data/format';
import { UserError, type Entry, type Person } from '../../data/model';
import { receiptReport } from '../../data/print';
import { toLedger } from '../../data/read';
import { personIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Face, RowText, SaveError } from '../shared/parts';
import { entryWords } from '../shared/send_file';
import useSendPdf from '../shared/send_pdf';
import { useWorkspace } from '../workspace/workspace';

/** Sends what was saved to the person it is about, as a PDF. With several people (a stock in) it asks who. Without the right to export, the entry goes in a few words. */
export default function ShareEntry({ entry }: { entry: Entry }) {
  const { t } = useLanguage();
  const { byId, base, can } = useWorkspace();
  const { form, send, label } = useSendPdf(async (person, words) => {
    const at = person.type === 'Workshop' ? 'workshops' : 'people';
    const found = await getDocs(query(collection(db, `${base}/${at}/${person.id}/lines`), orderBy('createdAt', 'desc'), limit(300)));
    // Only its own lines, so the receipt ends with what is true now, also when the entry was for an earlier day.
    const lines = toLedger(person, found.docs.map((d) => ({ ...d.data(), id: d.id })).filter((d) => 'entryId' in d && d.entryId === entry.id));
    if (!lines.length) throw new UserError('Could not prepare PDF.');
    return receiptReport(personIn(person, words !== null), lines, words);
  }, 'receipt');
  const about = !can('Export') ? [] : entry.personIds.map((id) => byId.get(id)).filter((p): p is Person => p !== undefined && can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance'))
    .sort((a, b) => Number(b.type === 'Workshop') - Number(a.type === 'Workshop'));
  const link = 'min-h-11 cursor-pointer font-bold text-accent disabled:cursor-progress';
  if (!about.length) return <a className={`${link} inline-flex items-center`} href={`https://wa.me/?text=${encodeURIComponent(entryWords(entry))}`} target="_blank" rel="noreferrer">{t('Share on WhatsApp')}</a>;
  return <div className="text-end">
    {about.length === 1 ? <button type="button" className={link} disabled={form.busy} onClick={() => void send(about[0]!)}>{label}</button>
      : <Modal title={t('Send PDF to')} component={({ open }) => <button type="button" className={link} disabled={form.busy} onClick={open}>{label}</button>}>
        {(close) => about.map((p) => <button key={p.id} type="button" className="row" onClick={() => { close(); void send(p); }}>
          <Face name={p.name} photo={p.photo} type={p.type} /><RowText title={p.name} detail={whatsappOf(p) ? <bdi>{p.phone}</bdi> : t('No phone number')} />
          {whatsappOf(p) ? <MessageCircle aria-hidden="true" className="text-accent" /> : <Share2 aria-hidden="true" className="text-accent" />}
        </button>)}
      </Modal>}
    <SaveError form={form} />
  </div>;
}
