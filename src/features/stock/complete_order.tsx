import { useState } from 'react';
import { rs, rupees } from '../../data/format';
import { payMethods, sum, type PayMethod, type Truck } from '../../data/model';
import { netField } from '../../data/postings';
import { dropBill, fullBill } from '../../data/truck_money';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import { Group, MoneyField } from '../shared/fields';
import { Result } from '../shared/form_layout';
import { Line, SaveButton, SaveError } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** "Complete order": the net amount that is accepted for the bill. What is still missing of it is taken now, and the rest is let go. */
export default function CompleteOrder({ truck, paid, close }: { truck: Truck; paid: number[]; close: () => void }) {
  const { t } = useLanguage();
  const { repo, byId } = useWorkspace();
  const [nets, setNets] = useState(() => truck.drops.map((d) => String(dropBill(d))));
  const [method, setMethod] = useState<PayMethod>('Cash');
  const form = useSave();
  const now = sum(truck.drops.map((_, i) => Math.max(0, rupees(nets[i]!) - (paid[i] ?? 0))), (amount) => amount);
  const save = () => form.save(() => repo.completeTruck(truck.id, nets.map(rupees), method), () => { toast.success(t('Order completed')); close(); });
  return <div className="space-y-3.5" onInput={form.clear}>
    {truck.drops.map((d, i) => {
      const letGo = fullBill(d) - rupees(nets[i]!);
      return <div key={i} className="space-y-2.5">
        {truck.drops.length > 1 && <h3 className="font-bold text-ink"><bdi>{byId.get(d.buyerId)?.name ?? t('Buyer')}</bdi></h3>}
        <Line label={t('Bill')} value={rs(fullBill(d))} />
        <Line label={t('Received before')} value={rs(paid[i] ?? 0)} />
        <MoneyField label={t('Net amount you accept')} value={nets[i]!} onText={(text) => setNets(nets.map((net, at) => (at === i ? text : net)))} error={form.errorOf(netField(i))} />
        {letGo > 0 && <p className="text-[0.8125rem] text-muted">{rs(letGo)} {t('will be let go')}</p>}
      </div>;
    })}
    <Result label={t('Receiving now')} value={rs(now)} tone="text-accent" />
    {now > 0 && <Group label={t('Paid by')}><Chips label={t('Paid by')} options={payMethods.map((one) => [one, t(one)] as const)} value={method} onChange={setMethod} /></Group>}
    <p className="text-[0.8125rem] text-muted">{t('After this, the weight, rate, bill and payments of this order are locked.')}</p>
    <SaveError form={form} boxes={truck.drops.map((_, i) => netField(i))} />
    <SaveButton form={form} type="button" className="btn btn-primary btn-large" onClick={() => void save()}>{t('Complete order')}</SaveButton>
  </div>;
}
