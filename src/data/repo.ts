import { arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, increment, query, serverTimestamp, where, writeBatch,
  type DocumentData, type DocumentReference, type WriteBatch } from 'firebase/firestore';
import { db } from '../config/firestore';
import { fullDay, munn, rateText, timeNow, today } from './format';
import * as rules from './postings';
import type { ExpenseDraft, PaymentDraft, PersonDelta, Posting, StockInDraft, TruckDraft } from './postings';
import { putPhotos } from './photos';
import { nameFields, anyName, fold, sameNames, tidy, type Names } from './names';
import { toTruck } from './read';
import { confirmSave } from './sync';
import { isStraight } from './truck_money';
import { blankWarehouse, blendAverage, hasPartner, ratePerMunn, UserError, type City, type Entry, type ExpenseType, type MeasureUnit, type Permission, type Person, type ReminderKind, type SlipKind,
  type Truck, type Warehouse } from './model';

export interface Actor { uid: string; name: string }
/** What a save needs to know about the open business; the lists are the live ones on screen. */
export interface RepoContext { bid: string; me: Actor; kgPerMunn: number; insideRate: number; people: Person[]; warehouses: Warehouse[] }

function checkCity(names: Names) {
  if (Math.max(names.en.length, names.ur.length) < 2) throw new UserError('Type the city name.', 'name');
}
const clean = (delta: PersonDelta) => Object.fromEntries(Object.entries(delta).filter(([, value]) => value));

/** What the person form saves; the totals are never written here. */
const personFields = (p: Person) => ({
  ...nameFields(p.names), type: p.type, extraTypes: p.extraTypes, cityId: p.cityId, area: p.area.trim(), phone: p.phone.trim(), fatherName: p.fatherName.trim(),
  ...(p.type === 'Partner' && { partnerRole: p.partnerRole ?? 'Collect', sharePercent: p.sharePercent }), ...(p.type === 'Workshop' && { partnerId: p.partnerId }),
  rate: p.rate, note: p.note, cnic: p.cnic, phone2: p.phone2, whatsapp: p.whatsapp, photo: p.photo, cnicPhoto: p.cnicPhoto,
});

/** The saved fields of a truck. */
const truckFields = ({ id: _id, pickups, ...fields }: Truck) => ({ ...fields, pickups: pickups.map(rules.pickupFields) });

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

/**
 * Every save of a business. The documents and fields are exactly those of the Android app's
 * FirestoreBusinessRepository: one batch holds the entry, ledger lines and all running totals, and the
 * entry keeps its `effects`, so either app can cancel what the other one saved.
 */
export function createRepo({ bid, me, kgPerMunn, insideRate, people, warehouses }: RepoContext) {
  const base = `businesses/${bid}`;
  const business = doc(db, base);
  const at = (path: string) => doc(db, `${base}/${path}`);
  const fresh = (name: string) => doc(collection(db, `${base}/${name}`));
  const byId = new Map(people.map((p) => [p.id, p]));
  const personDoc = (id: string) => at(`${byId.get(id)?.type === 'Workshop' ? 'workshops' : 'people'}/${id}`);
  const person = (id: string, field = 'personId') => {
    const found = byId.get(id);
    if (!found) throw new UserError('Choose who it is', field);
    return found;
  };
  const warehouse = (id: string, field = 'warehouseId') => {
    const found = warehouses.find((w) => w.id === id);
    if (!found) throw new UserError('Choose a warehouse', field);
    return found;
  };
  const commit = (batch: WriteBatch) => confirmSave(batch.commit());

  function logChange(batch: WriteBatch, what: string, kind: string, more: { from?: string; to?: string; reason?: string } = {}) {
    batch.set(fresh('changes'), {
      what, kind, who: me.name, time: `${fullDay(today())}, ${timeNow()}`, from: more.from ?? null, to: more.to ?? null, reason: more.reason ?? null,
      createdAt: serverTimestamp(),
    });
  }

  /** One line in the person's rate history, in the same batch as the change itself. The same fields as the phone app. */
  function keepRate(batch: WriteBatch, of: DocumentReference, from: number | null, to: number | null, day = today(), entryId: string | null = null) {
    if (from !== to) batch.set(doc(collection(db, `${of.path}/rates`)), { from, to, day, by: me.name, entryId, createdAt: serverTimestamp() });
  }
  /** The rates changed on a stock in or a truck become the usual ones, each with its line in the history. */
  function keepRates(batch: WriteBatch, rates: [string, number][], day: string, entryId: string) {
    for (const [id, rate] of rates) {
      batch.update(personDoc(id), { rate: rateText(String(rate)) });
      keepRate(batch, personDoc(id), ratePerMunn(byId.get(id)), rate, day, entryId);
    }
  }

  /** The price to your own business is kept for the next stock in or truck. */
  const keepInsideRate = (batch: WriteBatch, rate: number) => { if (rate !== insideRate) batch.update(business, { insideRate: rate }); };

  /** Stock and average cost of each warehouse as the writes of one batch leave them: a changed truck comes back and goes out again in one. */
  const inBatch = new WeakMap<WriteBatch, Map<string, { kg: number; average: number }>>();
  function held(batch: WriteBatch, id: string) {
    if (!inBatch.has(batch)) inBatch.set(batch, new Map(warehouses.map((w) => [w.id, { kg: w.stockKg, average: w.avgCostPerMunn }])));
    return inBatch.get(batch)!.get(id);
  }

  /** Adds (sign 1) or takes back (sign -1, on cancel) the running totals of a posting. */
  function applyTotals(batch: WriteBatch, p: Pick<Posting, 'people' | 'stock' | 'cost' | 'cash' | 'month' | 'day'>, sign: 1 | -1, refs?: Map<string, DocumentReference>) {
    const by = (value: number) => increment(sign * value);
    const ym = p.day.slice(0, 7);
    for (const [id, delta] of Object.entries(p.people)) {
      const changes = clean(delta);
      if (Object.keys(changes).length) batch.update(refs?.get(id) ?? personDoc(id), Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, by(v ?? 0)])));
    }
    for (const [id, kg] of Object.entries(p.stock)) {
      const now = held(batch, id);
      // What leaves goes at the average; what arrives, or is taken back, changes it.
      const average = now && (sign < 0 || kg > 0) ? blendAverage(now.kg, now.average, sign * kg, sign * (p.cost[id] ?? 0)) : now?.average;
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

  function addPosting(batch: WriteBatch, p: Posting, refs?: Map<string, DocumentReference>): string {
    const entry = fresh('entries');
    const lines = p.ledger.map(({ personId, ...line }, i) => {
      const ref = doc(db, `${(refs?.get(personId) ?? personDoc(personId)).path}/lines/${entry.id}_${i}`);
      batch.set(ref, { ...line, entryId: entry.id, day: p.day, createdAt: serverTimestamp() });
      return ref.path;
    });
    batch.set(entry, {
      kind: p.kind, title: p.title, detail: p.detail, amount: p.amount, weightKg: p.weightKg, day: p.day, month: p.day.slice(0, 7), time: timeNow(),
      by: me.name, byUid: me.uid, warehouseId: p.warehouseId, status: p.status, photos: p.photos, refId: p.refId, personIds: Object.keys(p.people),
      createdAt: serverTimestamp(),
      effects: { people: Object.fromEntries(Object.entries(p.people).map(([id, d]) => [id, clean(d)])), stock: p.stock, cost: p.cost, cash: p.cash, month: p.month, lines },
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
    applyTotals(batch, { people: fx.people ?? {}, stock: fx.stock ?? {}, cost: fx.cost ?? {}, cash: fx.cash ?? 0, month: fx.month ?? {}, day: String(saved.day ?? today()) }, -1);
    for (const path of fx.lines ?? []) batch.update(doc(db, path), { cancelled: true, replaced });
    batch.update(ref, { status: 'Cancelled', cancelReason: reason, cancelledBy: me.name });
    logChange(batch, String(saved.title ?? ''), 'Cancelled', { reason });
  }

  async function post(p: Posting) {
    const batch = writeBatch(db);
    const id = addPosting(batch, p);
    await commit(batch);
    return id;
  }

  /** The live entries of a truck: its sale and, when it was filled at the workshops, its purchase. Expenses that name the truck stand on their own. */
  const entriesOf = async (truckId: string) => (await getDocs(query(collection(db, `${base}/entries`), where('refId', '==', truckId)))).docs
    .filter((found) => ['Truck', 'StockIn'].includes(found.data().kind) && found.data().status !== 'Cancelled');

  /** Saves a truck with everything that comes with it: a new seller, the purchase, the sale, the shares and the rates. */
  function writeTruck(batch: WriteBatch, saved: Truck, added: Person[], from: Warehouse | null, photos: string[]) {
    const refs = new Map(added.map((p) => [p.id, at(`people/${p.id}`)]));
    for (const p of added) batch.set(refs.get(p.id)!, { ...personFields(p), balance: 0, createdAt: serverTimestamp() });
    const known = new Map([...byId, ...added.map((p) => [p.id, p] as const)]);
    if (isStraight(saved)) addPosting(batch, rules.stockIn(rules.purchaseOf(saved), known, null, kgPerMunn, saved), refs);
    const posting = rules.truck(saved, known, from);
    const entryId = addPosting(batch, { ...posting, photos, payload: { ...posting.payload, photos: saved.photos } });
    keepRates(batch, rules.newRates(saved, byId), saved.day, entryId);
    if (hasPartner(saved)) keepInsideRate(batch, saved.insideRate);
    return entryId;
  }

  /** Takes back the old entries and posts the new ones in one batch, so stock and balances never count both. */
  async function changeTruck(draft: TruckDraft, id: string, into: Warehouse | null, added: Person[]) {
    const ref = at(`trucks/${id}`);
    const old = toTruck({ ...(await getDoc(ref)).data(), id });
    const entries = await entriesOf(id);
    if (!entries.length) throw new UserError('This truck was cancelled.');
    const saved = rules.changedTruck(old, draft, into);
    const batch = writeBatch(db);
    for (const entry of entries) takeBack(batch, entry.ref, entry.data(), 'Truck changed', true);
    // What the old entry took out of this warehouse is back before the new one leaves.
    const entryId = writeTruck(batch, saved, added, into && old.warehouseId === into.id ? { ...into, stockKg: into.stockKg + old.kg } : into, draft.slipPhotos);
    batch.update(ref, truckFields(saved));
    await commit(batch);
    return { truck: saved, entryId };
  }

  async function changePayment(draft: PaymentDraft, id: string) {
    const ref = at(`entries/${id}`);
    const old = (await getDoc(ref)).data();
    if (!old || old.status === 'Cancelled') throw new UserError('This entry was cancelled.');
    const posting = rules.payment(draft, person(draft.personId));
    const had = (old.photos ?? []) as string[];
    const batch = writeBatch(db);
    takeBack(batch, ref, old, 'Payment changed', true);
    const entryId = addPosting(batch, { ...posting, refId: old.refId ?? null, photos: draft.photos.filter((photo) => !had.includes(photo)), payload: { ...posting.payload, photos: draft.photos } });
    await commit(batch);
    return entryId;
  }

  const one = async (write: (batch: WriteBatch) => void) => { const batch = writeBatch(db); write(batch); await commit(batch); };

  return {
    base,
    async saveStockIn(typed: StockInDraft) {
      const into = warehouse(typed.warehouseId);
      const { draft, added } = rules.resolveSellers(typed, people, into, () => fresh('people').id);
      const posting = rules.stockIn(draft, new Map([...byId, ...added.map((p) => [p.id, p] as const)]), into, kgPerMunn);
      // A new seller is saved in the same batch, so the two arrive together even offline.
      const batch = writeBatch(db);
      const refs = new Map(added.map((p) => [p.id, at(`people/${p.id}`)]));
      for (const p of added) batch.set(refs.get(p.id)!, { ...personFields(p), balance: 0, createdAt: serverTimestamp() });
      const id = addPosting(batch, posting, refs);
      keepRates(batch, rules.newRates(draft, byId), draft.day, id);
      if (draft.pickups.some((p) => p.partnerId)) keepInsideRate(batch, draft.insideRate);
      await commit(batch);
      return id;
    },

    async sendTruck(typed: TruckDraft): Promise<{ truck: Truck; entryId: string }> {
      const from = isStraight(typed) ? null : warehouse(typed.warehouseId);
      const { draft, added } = rules.resolveSellers(typed, people, from ?? warehouses[0] ?? blankWarehouse, () => fresh('people').id);
      if (draft.id) return changeTruck(draft, draft.id, from, added);
      const ref = fresh('trucks');
      const saved = rules.newTruck(ref.id, draft, from, timeNow());
      const batch = writeBatch(db);
      const entryId = writeTruck(batch, saved, added, from, saved.photos);
      batch.set(ref, { ...truckFields(saved), createdAt: serverTimestamp() });
      await commit(batch);
      return { truck: saved, entryId };
    },

    async markDelivered(truckId: string) {
      const found = await getDocs(query(collection(db, `${base}/entries`), where('refId', '==', truckId)));
      await one((batch) => {
        batch.update(at(`trucks/${truckId}`), { step: 'Delivered' });
        for (const entry of found.docs) {
          const e: DocumentData = entry.data();
          if (e.kind === 'Truck' && e.status === 'OnRoad') batch.update(entry.ref, { status: 'Done', detail: String(e.detail ?? '').replace('on road', 'delivered') });
        }
      });
    },

    async addTruckPhotos(truckId: string, photos: string[]) {
      await one((batch) => {
        batch.update(at(`trucks/${truckId}`), { photos: arrayUnion(...photos) });
        batch.update(business, { photoCount: increment(photos.length) });
        putPhotos(batch, base, photos);
      });
    },

    savePayment: async (draft: PaymentDraft) => draft.changes ? changePayment(draft, draft.changes) : post(rules.payment(draft, person(draft.personId))),
    payWages: async (personId: string, fromAdvance: number, cash: number) => post(rules.wages(person(personId), fromAdvance, cash)),
    saveExpense: async (draft: ExpenseDraft, typeName: string, paidToId: string) => post(rules.expense(draft, typeName, byId.get(paidToId))),
    moveStock: async (fromId: string, toId: string, kg: number, truckNumber: string, cost: number, photos: string[]) =>
      post(rules.move(warehouse(fromId, 'fromId'), warehouse(toId, 'toId'), kg, truckNumber, cost, photos)),

    async correctStock(warehouseId: string, countedKg: number, reason: string, photos: string[]) {
      const w = warehouse(warehouseId);
      const batch = writeBatch(db);
      addPosting(batch, rules.correction(w, countedKg, reason, photos));
      logChange(batch, `Stock · ${w.name}`, 'Edited', { from: `${munn(w.stockKg)} munn`, to: `${munn(countedKg)} munn` });
      await commit(batch);
    },

    async cancelEntry(entry: Entry, reason: string) {
      if (!reason.trim()) throw new UserError('Choose or type a reason.', 'reason');
      const ref = at(`entries/${entry.id}`);
      const saved: DocumentData | undefined = (await getDoc(ref)).data();
      if (!saved) throw new UserError('This entry was not found.');
      if (saved.status === 'Cancelled') return;
      // A truck and what was bought for it are cancelled together.
      const together = saved.refId && ['Truck', 'StockIn'].includes(saved.kind) ? await entriesOf(saved.refId) : [];
      await one((batch) => {
        if (!together.length) return takeBack(batch, ref, saved, reason);
        for (const found of together) takeBack(batch, found.ref, found.data(), reason);
        batch.update(at(`trucks/${saved.refId}`), { cancelled: true });
      });
    },

    async savePerson(p: Person, openingBalance = 0, advanceNow = 0): Promise<string> {
      if (!anyName(p.names)) throw new UserError('Type a name', 'name');
      rules.checkDuplicate(p, people);
      const fields = personFields(p);
      const batch = writeBatch(db);
      putPhotos(batch, base, [p.photo, p.cnicPhoto]);
      if (p.id) {
        batch.update(personDoc(p.id), fields);
        const known = byId.get(p.id);
        if (known) keepRate(batch, personDoc(p.id), ratePerMunn(known), ratePerMunn(p));
        await commit(batch);
        return p.id;
      }
      const ref = fresh(p.type === 'Workshop' ? 'workshops' : 'people');
      batch.set(ref, { ...fields, balance: openingBalance, createdAt: serverTimestamp() });
      keepRate(batch, ref, null, ratePerMunn(p));
      if (openingBalance !== 0) {
        const { personId: _id, ...line } = rules.openingLine(ref.id, openingBalance);
        batch.set(doc(db, `${ref.path}/lines/opening`), { ...line, entryId: '', day: today(), createdAt: serverTimestamp() });
      }
      const advance = rules.initialAdvance({ ...p, id: ref.id }, advanceNow);
      if (advance) addPosting(batch, advance, new Map([[ref.id, ref]]));
      await commit(batch);
      return ref.id;
    },

    /** This partner shares the profit of these workshops; the ones taken off his list are all yours again. Trucks already saved keep what was agreed then. */
    shareWorkshops: (partnerId: string, ids: string[]) => one((batch) => {
      for (const p of people.filter((x) => x.type === 'Workshop')) {
        const shared = ids.includes(p.id);
        if (shared !== (p.partnerId === partnerId)) batch.update(personDoc(p.id), { partnerId: shared ? partnerId : null });
      }
    }),

    async saveWarehouse(w: Warehouse, openingKg = 0): Promise<string> {
      if (!w.name.trim()) throw new UserError('Type a name', 'name');
      const ref = w.id ? at(`warehouses/${w.id}`) : fresh('warehouses');
      await one((batch) => {
        putPhotos(batch, base, [w.photo]);
        batch.set(ref, {
          pin: w.pin, photo: w.photo, name: w.name.trim(), cityId: w.cityId, address: w.address, inCharge: w.inCharge, rent: w.rent, capacityKg: w.capacityKg,
          active: w.active, ...(w.id ? {} : { stockKg: openingKg, avgCostPerMunn: 0, fullCost: true }),
        }, { merge: true });
      });
      return ref.id;
    },

    saveBusiness: (fields: { name: string; phone: string; officeAddress: string; logoPhotoId: string | null }) => one((batch) => {
      putPhotos(batch, base, [fields.logoPhotoId]);
      batch.update(business, fields);
      // The business list of the owner's own login shows the name and logo too.
      batch.set(doc(db, `users/${me.uid}`), { businesses: { [bid]: { name: fields.name, logoPhotoId: fields.logoPhotoId } } }, { merge: true });
    }),
    /** The owner is past the last setup step (the field keeps its old name in the database). */
    finishSetup: () => one((batch) => batch.update(business, { onboardingSkipped: true })),

    addSlip: (photo: string, kind: SlipKind, title: string) => one((batch) => {
      batch.set(fresh('slips'), { photo, kind, title, day: today(), createdAt: serverTimestamp() });
      putPhotos(batch, base, [photo]);
      batch.update(business, { photoCount: increment(1) });
    }),

    async addReminder(personId: string, amount: number, day: string, note: string, photos: string[] = []) {
      const p = person(personId);
      const kind: ReminderKind = p.type === 'Buyer' ? 'ToTake' : p.type === 'Labourer' ? 'Wages' : 'ToPay';
      await one((batch) => {
        batch.set(fresh('reminders'), { title: note.trim() || (kind === 'ToTake' ? 'Take payment' : 'Pay'), detail: p.name, amount, kind, day, personId, done: false, photos });
        putPhotos(batch, base, photos);
        if (photos.length) batch.update(business, { photoCount: increment(photos.length) });
      });
    },
    setReminderDone: (id: string, done: boolean) => one((batch) => batch.update(at(`reminders/${id}`), { done })),

    async addExpenseType(name: string, urdu: string, all: ExpenseType[]) {
      if (!name.trim()) throw new UserError('Type a name', 'name');
      if (all.some((item) => fold(item.name) === fold(name))) throw new UserError('There is already a type with this name.', 'name');
      await one((batch) => batch.set(fresh('expenseTypes'), { name: name.trim(), urdu: urdu.trim(), icon: 'receipt', shown: true, order: all.length }));
    },
    setExpenseTypeShown: (id: string, shown: boolean) => one((batch) => batch.update(at(`expenseTypes/${id}`), { shown })),

    async saveUnit(id: string | null, name: string, kg: number, all: MeasureUnit[]) {
      if (!name.trim()) throw new UserError('Type a name', 'name');
      if (kg <= 0) throw new UserError('Type the weight', 'kg');
      if (all.some((item) => item.id !== id && fold(item.name) === fold(name))) throw new UserError('You already have this unit.', 'name');
      await one((batch) => batch.set(id ? at(`units/${id}`) : fresh('units'), { name: name.trim(), kg }, { merge: true }));
    },

    /** A city with this name that was hidden comes back instead. Gives its id. */
    async addCity(typed: Names, all: City[]): Promise<string> {
      const names = tidy(typed);
      checkCity(names);
      const same = all.find((city) => sameNames(city.names, names));
      if (same && !same.hidden) throw new UserError('You already have this city.', 'name');
      const ref = same ? at(`cities/${same.id}`) : fresh('cities');
      await one((batch) => {
        if (same) batch.update(ref, { ...nameFields({ en: same.names.en || names.en, ur: same.names.ur || names.ur }), hidden: false });
        else batch.set(ref, { ...nameFields(names), hidden: false, createdAt: serverTimestamp() });
      });
      return ref.id;
    },
    /** People, workshops and warehouses keep the city's id, so the new names show everywhere at once. */
    async renameCity(id: string, typed: Names, all: City[]) {
      const names = tidy(typed);
      checkCity(names);
      if (all.some((city) => city.id !== id && sameNames(city.names, names))) throw new UserError('You already have this city.', 'name');
      await one((batch) => batch.update(at(`cities/${id}`), nameFields(names)));
    },
    setCityHidden: (id: string, hidden: boolean) => one((batch) => batch.update(at(`cities/${id}`), { hidden })),

    addStaffDocument: (uid: string, member: { name: string; login: string; role: string; permissions: Permission[] }, warehouseIds: string[]) =>
      one((batch) => batch.set(at(`staff/${uid}`), { ...member, warehouseIds })),
    setPermission: (id: string, permission: Permission, on: boolean) =>
      one((batch) => batch.update(at(`staff/${id}`), { permissions: on ? arrayUnion(permission) : arrayRemove(permission) })),
    setPermissions: (id: string, permissions: Permission[]) => one((batch) => batch.update(at(`staff/${id}`), { permissions })),
    setStaffScope: (id: string, scope: { warehouseIds?: string[]; cities?: string[] }) => one((batch) => batch.update(at(`staff/${id}`), scope)),
  };
}
export type Repo = ReturnType<typeof createRepo>;
