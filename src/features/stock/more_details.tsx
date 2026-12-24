import { rs, rupees } from '../../data/format';
import { sum, type Cost } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Accordion } from '../../ui';
import Costs from '../shared/add_cost';
import { NumberField, PhotosField, TextField } from '../shared/fields';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

export interface Details { rent: string; note: string; costs: Cost[]; photos: string[] }
export const noDetails: Details = { rent: '', note: '', costs: [], photos: [] };

/** Rent, other costs, a note and slip photos: not needed most days, so they are folded away. */
export default function MoreDetails({ value, onChange }: { value: Details; onChange: (value: Details) => void }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const set = (part: Partial<Details>) => onChange({ ...value, ...part });
  const money = rupees(value.rent) + sum(value.costs, (c) => c.amount);
  const filled = [money > 0 && (can('SeeRates') ? rs(money) : HIDDEN), value.note.trim() && t('Note'), value.photos.length > 0 && `${value.photos.length} ${t('photos')}`].filter(Boolean).join(' · ');

  return <Accordion items={[{
    id: 'more',
    title: <span>{t('More details')}<span className="sub font-normal">{filled || t('Rent, costs, note, slip photos')}</span></span>,
    content: <div className="space-y-3.5 pt-1">
      <NumberField label={t('Loader rickshaw rent')} placeholder="Rs 0" value={value.rent} onText={(rent) => set({ rent })} />
      <TextField label={t('Note (optional)')} placeholder={t('Anything to remember')} value={value.note} onText={(note) => set({ note })} />
      <Costs costs={value.costs} onChange={(costs) => set({ costs })} placeholder={t('Tea and food')} hint={t('It is added to the cost of this stock in.')}>
        <PhotosField label={t('Slip photos')} ids={value.photos} onChange={(photos) => set({ photos })} />
      </Costs>
    </div>,
  }]} />;
}
