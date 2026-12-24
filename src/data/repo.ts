import { arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, increment, query, serverTimestamp, where, writeBatch,
  type DocumentData, type DocumentReference, type WriteBatch } from 'firebase/firestore';
import { db } from '../config/firestore';
import { fullDay, munn, rateText, timeNow, today } from './format';
import * as rules from './postings';
import type { ExpenseDraft, PaymentDraft, PersonDelta, Posting, StockInDraft, TruckDraft } from './postings';
import { putPhotos } from './photos';
import { nameFields, anyName, fold, sameNames, tidy, type Names } from './names';
import { confirmSave } from './sync';
import { ratePerMunn, UserError, type City, type Entry, type ExpenseType, type MeasureUnit, type Permission, type Person, type ReminderKind, type SlipKind,
  type Truck, type Warehouse } from './model';

export interface Actor { uid: string; name: string }
/** What a save needs to know about the open business; the lists are the live ones on screen. */
export interface RepoContext { bid: string; me: Actor; kgPerMunn: number; people: Person[]; warehouses: Warehouse[] }

function checkCity(names: Names) {
  if (Math.max(names.en.length, names.ur.length) < 2) throw new UserError('Type the city name.', 'name');
}
const clean = (delta: PersonDelta) => Object.fromEntries(Object.entries(delta).filter(([, value]) => value));

/** What the person form saves; the totals are never written here. */
const personFields = (p: Person) => ({
  ...nameFields(p.names), type: p.type, extraTypes: p.extraTypes, cityId: p.cityId, area: p.area.trim(), phone: p.phone.trim(), fatherName: p.fatherName.trim(),
  rate: p.rate, note: p.note, cnic: p.cnic, phone2: p.phone2, whatsapp: p.whatsapp, photo: p.photo, cnicPhoto: p.cnicPhoto,
});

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
export function createRepo({ bid, me, kgPerMunn, people, warehouses }: RepoContext) {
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
  function keepRate(batch: WriteBatch, of: DocumentReference, from: number | null, to: number | null, day = today()) {
    if (from !== to) batch.set(doc(collection(db, `${of.path}/rates`)), { from, to, day, by: me.name, createdAt: serverTimestamp() });
  }

  /** Adds (sign 1) or takes back (sign -1, on cancel) the running totals of a posting. */
  function applyTotals(batch: WriteBatch, p: Pick<Posting, 'people' | 'stock' | 'cash' | 'month' | 'day'>, sign: 1 | -1, refs?: Map<string, DocumentReference>) {
    const by = (value: number) => increment(sign * value);
    const ym = p.day.slice(0, 7);
    for (const [id, delta] of Object.entries(p.people)) {
      const changes = clean(delta);
      if (Object.keys(changes).length) batch.update(refs?.get(id) ?? personDoc(id), Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, by(v ?? 0)])));
    }
    for (const [id, kg] of Object.entries(p.stock)) {
      batch.update(at(`warehouses/${id}`), { stockKg: by(kg) });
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
      effects: { people: Object.fromEntries(Object.entries(p.people).map(([id, d]) => [id, clean(d)])), stock: p.stock, cash: p.cash, month: p.month, lines },
      ...p.payload,
    });
    applyTotals(batch, p, 1, refs);
    for (const [id, average] of Object.entries(p.average)) batch.update(at(`warehouses/${id}`), { avgCostPerMunn: average });
    batch.update(business, { entryCount: increment(1), photoCount: increment(p.photos.length) });
    putPhotos(batch, base, p.photos);
    return entry.id;
  }

  async function post(p: Posting) {
    const batch = writeBatch(db);
    const id = addPosting(batch, p);
    await commit(batch);
    return id;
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
      for (const [workshopId, rate] of rules.newRates(draft, byId)) {
        batch.update(personDoc(workshopId), { rate: rateText(String(rate)) });
        keepRate(batch, personDoc(workshopId), ratePerMunn(byId.get(workshopId)), rate, draft.day);
      }
      await commit(batch);
      return id;
    },

    async sendTruck(draft: TruckDraft): Promise<Truck> {
      const from = warehouse(draft.warehouseId);
      const ref = fresh('trucks');
      const saved = rules.newTruck(ref.id, draft, from, timeNow());
      const batch = writeBatch(db);
      addPosting(batch, rules.truck(saved, byId, from));
      const { id: _id, ...fields } = saved;
      batch.set(ref, { ...fields, createdAt: serverTimestamp() });
      await commit(batch);
      return saved;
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

    savePayment: async (draft: PaymentDraft) => post(rules.payment(draft, person(draft.personId))),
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

    /** Entries are never deleted: the effects stored on the entry are taken back and it is marked Cancelled. */
    async cancelEntry(entry: Entry, reason: string) {
      if (!reason.trim()) throw new UserError('Choose or type a reason.', 'reason');
      const ref = at(`entries/${entry.id}`);
      const saved: DocumentData | undefined = (await getDoc(ref)).data();
      if (!saved) throw new UserError('This entry was not found.');
      if (saved.status === 'Cancelled') return;
      const fx = (saved.effects ?? {}) as Partial<Posting> & { lines?: string[] };
      const batch = writeBatch(db);
      applyTotals(batch, { people: fx.people ?? {}, stock: fx.stock ?? {}, cash: fx.cash ?? 0, month: fx.month ?? {}, day: String(saved.day ?? today()) }, -1);
      for (const path of fx.lines ?? []) batch.update(doc(db, path), { cancelled: true });
      batch.update(ref, { status: 'Cancelled', cancelReason: reason, cancelledBy: me.name });
      logChange(batch, String(saved.title ?? ''), 'Cancelled', { reason });
      await commit(batch);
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

    async saveWarehouse(w: Warehouse, openingKg = 0): Promise<string> {
      if (!w.name.trim()) throw new UserError('Type a name', 'name');
      const ref = w.id ? at(`warehouses/${w.id}`) : fresh('warehouses');
      await one((batch) => {
        putPhotos(batch, base, [w.photo]);
        batch.set(ref, {
          pin: w.pin, photo: w.photo, name: w.name.trim(), cityId: w.cityId, address: w.address, inCharge: w.inCharge, rent: w.rent, capacityKg: w.capacityKg,
          active: w.active, ...(w.id ? {} : { stockKg: openingKg, avgCostPerMunn: 0 }),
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

    async addReminder(personId: string, amount: number, day: string, note: string) {
      const p = person(personId);
      const kind: ReminderKind = p.type === 'Buyer' ? 'ToTake' : p.type === 'Labourer' ? 'Wages' : 'ToPay';
      await one((batch) => batch.set(fresh('reminders'), {
        title: note.trim() || (kind === 'ToTake' ? 'Take payment' : 'Pay'), detail: p.name, amount, kind, day, personId, done: false,
      }));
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
