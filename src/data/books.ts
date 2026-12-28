import { collection, doc, increment, serverTimestamp, type DocumentData, type DocumentReference, type WriteBatch } from 'firebase/firestore';
import { db } from '../config/firestore';
import { fullDay, timeNow, today } from './format';
import { blendAverage, type Warehouse } from './model';
import { putPhotos } from './photos';
import type { PersonDelta, Posting } from './postings';

export interface Actor { uid: string; name: string }
const clean = (delta: PersonDelta) => Object.fromEntries(Object.entries(delta).filter(([, value]) => value));

/** {"byCity.x": 5} becomes {byCity: {x: 5}}, so a merge adds to nested counters. */
function nested(flat: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    const dot = key.indexOf('.');
    if (dot < 0) out[key] = value;
    else out[key.slice(0, dot)] = { ...(out[key.slice(0, dot)] as object | undefined), [key.slice(dot + 1)]: value };
  }
  return out;
}

/** Where postings are written: the open business, or another one of the same owner. Everything goes into a batch the caller sends. */
export function createBooks({ bid, me, warehouses, isWorkshop }: { bid: string; me: Actor; warehouses: Warehouse[]; isWorkshop: (id: string) => boolean }) {
  const base = `businesses/${bid}`;
  const business = doc(db, base);
  const at = (path: string) => doc(db, `${base}/${path}`);
  const fresh = (name: string) => doc(collection(db, `${base}/${name}`));
  const personDoc = (id: string) => at(`${isWorkshop(id) ? 'workshops' : 'people'}/${id}`);

  function logChange(batch: WriteBatch, what: string, kind: string, more: { from?: string; to?: string; reason?: string } = {}) {
    batch.set(fresh('changes'), {
      what, kind, who: me.name, time: `${fullDay(today())}, ${timeNow()}`, from: more.from ?? null, to: more.to ?? null, reason: more.reason ?? null,
      createdAt: serverTimestamp(),
    });
  }

  /** Stock and average cost of each warehouse as the writes of one batch leave them: a changed truck comes back and goes out again in one. */
  const inBatch = new WeakMap<WriteBatch, Map<string, { kg: number; average: number }>>();
  function held(batch: WriteBatch, id: string) {
    if (!inBatch.has(batch)) inBatch.set(batch, new Map(warehouses.map((w) => [w.id, { kg: w.stockKg, average: w.avgCostPerMunn }])));
    return inBatch.get(batch)!.get(id);
  }

  /** Adds (sign 1) or takes back (sign -1, on cancel) the running totals of a posting. */
  function applyTotals(batch: WriteBatch, p: Pick<Posting, 'people' | 'stock' | 'cost' | 'exact' | 'lots' | 'cash' | 'month' | 'day'>, sign: 1 | -1, refs?: Map<string, DocumentReference>) {
    const by = (value: number) => increment(sign * value);
    const ym = p.day.slice(0, 7);
    for (const [id, delta] of Object.entries(p.lots)) batch.update(at(`lots/${id}`), { kg: by(delta.kg), cost: by(delta.cost) });
    for (const [id, delta] of Object.entries(p.people)) {
      const changes = clean(delta);
      if (Object.keys(changes).length) batch.update(refs?.get(id) ?? personDoc(id), Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, by(v ?? 0)])));
    }
    for (const [id, kg] of Object.entries(p.stock)) {
      const now = held(batch, id);
      // What leaves goes at the average; what arrives, is taken back, or was shared and has its own cost, changes it.
      const average = now && (sign < 0 || kg > 0 || p.exact) ? blendAverage(now.kg, now.average, sign * kg, sign * (p.cost[id] ?? 0)) : now?.average;
      batch.update(at(`warehouses/${id}`), { stockKg: by(kg), ...(now && average !== now.average && { avgCostPerMunn: average }) });
      if (now) Object.assign(now, { kg: now.kg + sign * kg, average });
      batch.set(at(`warehouseMonths/${id}_${ym}`), { [kg > 0 ? 'inKg' : 'outKg']: by(Math.abs(kg)) }, { merge: true });
    }
    if (p.cash !== 0) {
      batch.update(business, { cash: by(p.cash) });
      batch.set(at(`days/${p.day}`), { [p.cash > 0 ? 'moneyIn' : 'moneyOut']: by(Math.abs(p.cash)) }, { merge: true });
    }
    if (Object.keys(p.month).length) {
      batch.set(at(`months/${ym}`), nested(Object.fromEntries(Object.entries(p.month).map(([k, v]) => [k, by(v)]))), { merge: true });
    }
  }

  function addPosting(batch: WriteBatch, p: Posting, refs?: Map<string, DocumentReference>, entry = fresh('entries')): string {
    const lines = p.ledger.map(({ personId, ...line }, i) => {
      const ref = doc(db, `${(refs?.get(personId) ?? personDoc(personId)).path}/lines/${entry.id}_${i}`);
      batch.set(ref, { ...line, entryId: entry.id, day: p.day, createdAt: serverTimestamp() });
      return ref.path;
    });
    const newLots = p.newLots.map((lot, i) => ({ id: `${entry.id}_${i}`, lot }));
    for (const { id, lot } of newLots) batch.set(at(`lots/${id}`), { ...lot, createdAt: p.firstSaved ? new Date(p.firstSaved) : serverTimestamp() });
    batch.set(entry, {
      kind: p.kind, title: p.title, detail: p.detail, amount: p.amount, weightKg: p.weightKg, day: p.day, month: p.day.slice(0, 7), time: timeNow(),
      by: me.name, byUid: me.uid, warehouseId: p.warehouseId, status: p.status, photos: p.photos, refId: p.refId, personIds: p.personIds ?? Object.keys(p.people),
      createdAt: serverTimestamp(),
      effects: { people: Object.fromEntries(Object.entries(p.people).map(([id, d]) => [id, clean(d)])), stock: p.stock, cost: p.cost, cash: p.cash, month: p.month, lines,
        lots: { ...p.lots, ...Object.fromEntries(newLots.map(({ id, lot }) => [id, { kg: lot.kg, cost: lot.cost }])) } },
      ...p.payload,
    });
    applyTotals(batch, p, 1, refs);
    batch.update(business, { entryCount: increment(1), photoCount: increment(p.photos.length) });
    putPhotos(batch, base, p.photos);
    return entry.id;
  }

  /** Takes back everything an entry did and marks it Cancelled. Entries are never deleted. When another one `replaced` it, ledgers show only that one. */
  function takeBack(batch: WriteBatch, ref: DocumentReference, saved: DocumentData, reason: string, replaced = false) {
    const fx = (saved.effects ?? {}) as Partial<Posting> & { lines?: string[] };
    applyTotals(batch, { people: fx.people ?? {}, stock: fx.stock ?? {}, cost: fx.cost ?? {}, exact: false, lots: fx.lots ?? {}, cash: fx.cash ?? 0, month: fx.month ?? {}, day: String(saved.day ?? today()) }, -1);
    for (const path of fx.lines ?? []) batch.update(doc(db, path), { cancelled: true, replaced });
    batch.update(ref, { status: 'Cancelled', cancelReason: reason, cancelledBy: me.name });
    logChange(batch, String(saved.title ?? ''), 'Cancelled', { reason });
  }

  return { bid, warehouses, business, at, fresh, personDoc, logChange, addPosting, takeBack };
}
export type Books = ReturnType<typeof createBooks>;
