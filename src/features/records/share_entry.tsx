import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { MessageCircle, Share2 } from 'lucide-react';
import { db } from '../../config/firestore';
import { safeFileName, whatsappOf } from '../../data/format';
import { UserError, type Entry, type Person } from '../../data/model';
import { receiptReport } from '../../data/print';
import { toLedger } from '../../data/read';
import { personIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Group } from '../shared/fields';
import { PersonLine, SaveError } from '../shared/parts';
import { entryWords } from '../shared/send_file';
import useSendPaper, { SendButton } from '../shared/send_paper';
import { PaperChoices, printWords, usePaperChoices } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

/** Sends what was saved to the person it is about, as a picture or PDF. Without the right to export, the entry goes in a few words. */
export default function ShareEntry({ entry }: { entry: Entry }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const about = !can('Export') ? [] : entry.personIds.map((id) => byId.get(id)).filter((p): p is Person => p !== undefined && can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance'))
    .sort((a, b) => Number(b.type === 'Workshop') - Number(a.type === 'Workshop'));
  const link = 'min-h-11 cursor-pointer font-bold text-accent';
  if (!about.length) return <a className={`${link} inline-flex items-center`} href={`https://wa.me/?text=${encodeURIComponent(entryWords(entry))}`} target="_blank" rel="noreferrer">{t('Share on WhatsApp')}</a>;
  return <Modal title={t('Send receipt')} component={({ open }) => <button type="button" className={link} onClick={open}>{t('Send on WhatsApp')}</button>}>
    {(close) => <Receipt entry={entry} about={about} close={close} />}
  </Modal>;
}

/** The receipt of this entry for one of the people it is `about`. With several (a stock in) it asks who. */
function Receipt({ entry, about, close }: { entry: Entry; about: Person[]; close: () => void }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const choices = usePaperChoices();
  const { form, send } = useSendPaper();
  const sendTo = (person: Person) => void send(async () => {
    const words = await printWords(choices.language);
    const at = person.type === 'Workshop' ? 'workshops' : 'people';
    const found = await getDocs(query(collection(db, `${base}/${at}/${person.id}/lines`), orderBy('createdAt', 'desc'), limit(300)));
    // Only its own lines, so the receipt ends with what is true now, also when the entry was for an earlier day.
    const lines = toLedger(person, found.docs.map((d) => ({ ...d.data(), id: d.id })).filter((d) => 'entryId' in d && d.entryId === entry.id));
    if (!lines.length) throw new UserError('Could not prepare it.');
    return receiptReport(personIn(person, words !== null), lines, words);
  }, { ...choices, look: 'Phone page', fileName: safeFileName(`${person.names.en || person.name}-receipt`), whatsapp: whatsappOf(person), onSent: close });
  const [one] = about;
  return <div className="space-y-4">
    <PaperChoices {...choices} one />
    {about.length === 1 && one ? <SendButton form={form} whatsapp={whatsappOf(one)} onClick={() => sendTo(one)} /> : <Group label={t(form.busy ? 'Preparing…' : 'Send to')}>
      <SaveError form={form} />
      {about.map((p) => <button key={p.id} type="button" className="row" disabled={form.busy} onClick={() => sendTo(p)}>
        <PersonLine person={p} detail={whatsappOf(p) ? <bdi>{t(p.phone)}</bdi> : t('No phone number')} />
        {whatsappOf(p) ? <MessageCircle aria-hidden="true" className="text-accent" /> : <Share2 aria-hidden="true" className="text-accent" />}
      </button>)}
    </Group>}
  </div>;
}
