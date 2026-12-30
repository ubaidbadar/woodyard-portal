import { arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, increment, orderBy, query, serverTimestamp, where, writeBatch,
  type DocumentData, type DocumentReference, type WriteBatch } from 'firebase/firestore';
import { db } from '../config/firestore';
import { munn, rateText, timeNow, today } from './format';
import * as rules from './postings';
import type { DropWeight, ExpenseDraft, PaymentDraft, Posting, SaleDraft, StockInDraft, TruckDraft } from './postings';
import { createBooks, type Actor, type Books } from './books';
import { noneTaken, ownBusiness, ownBusinessId, take, withTruck, type Lot, type LotDelta, type Taken } from './lots';
import { putPhotos } from './photos';
import { nameFields, anyName, fold, sameNames, tidy, type Names } from './names';
import { firstSaved, toEntry, toLot, toTruck, toWarehouse } from './read';
import { confirmSave } from './sync';
import { isStraight, paidDrops, stockKg } from './truck_money';
import { firstBuyer, missingNumbers, nextNumber, numbered, withNumber } from './truck_numbers';
import { blankWarehouse, hasPartner, ratePerMunn, sum, UserError, type City, type Entry, type ExpenseType, type MeasureUnit, type PayMethod, type Permission, type Person, type ReminderKind, type SlipKind,
  type Truck, type Warehouse } from './model';

/** What a save needs to know about the open business; the lists are the live ones on screen. */
export interface RepoContext { bid: string; businessName: string; me: Actor; kgPerMunn: number; insideRate: number; people: Person[]; warehouses: Warehouse[] }

function checkCity(names: Names) {
  if (Math.max(names.en.length, names.ur.length) < 2) throw new UserError('Type a name', 'name');
}

/** What an entry of a truck itself can be. */
const TRUCK_KINDS = ['Truck', 'StockIn', 'Move'];

/** What the person form saves; the totals are never written here. */
const personFields = (p: Person) => ({
  ...nameFields(p.names), type: p.type, extraTypes: p.extraTypes, cityId: p.cityId, area: p.area.trim(), phone: p.phone.trim(), fatherName: p.fatherName.trim(),
  ...(p.type === 'Partner' && { partnerRole: p.partnerRole ?? 'Collect', sharePercent: p.sharePercent }), ...(p.type === 'Workshop' && { partnerId: p.partnerId }),
  rate: p.rate, note: p.note, cnic: p.cnic, phone2: p.phone2, whatsapp: p.whatsapp, photo: p.photo, cnicPhoto: p.cnicPhoto,
});

/** The saved fields of a truck. */
const truckFields = ({ id: _id, pickups, drops, ...fields }: Truck) => ({ ...fields, drops: drops.map((d) => ({ ...d, byFactory: d.byFactory === true, backKg: d.backKg ?? 0 })), pickups: pickups.map(rules.pickupFields) });

/**
 * Every save of a business. The documents and fields are exactly those of the Android app's
 * FirestoreBusinessRepository: one batch holds the entry, ledger lines and all running totals, and the
 * entry keeps its `effects`, so either app can cancel what the other one saved.
 */
export function createRepo({ bid, businessName, me, kgPerMunn, insideRate, people, warehouses }: RepoContext) {
  const base = `businesses/${bid}`;
  const byId = new Map(people.map((p) => [p.id, p]));
  const books = createBooks({ bid, me, warehouses, isWorkshop: (id) => byId.get(id)?.type === 'Workshop' });
  const { business, at, fresh, personDoc, logChange, addPosting, takeBack } = books;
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

  /** The price to your own business is kept for the next truck. */
  const keepInsideRate = (batch: WriteBatch, rate: number) => { if (rate !== insideRate) batch.update(business, { insideRate: rate }); };

  async function post(p: Posting) {
    const batch = writeBatch(db);
    const id = addPosting(batch, p);
    await commit(batch);
    return id;
  }

  /** The live entries of a truck: its sale, what was bought at the workshops for it, and what came back. Expenses that name the truck stand on their own. */
  const entriesOf = async (truckId: string) => (await getDocs(query(collection(db, `${base}/entries`), where('refId', '==', truckId)))).docs
    .filter((found) => TRUCK_KINDS.includes(found.data().kind) && found.data().status !== 'Cancelled');

  /** What is left of every stock in, for whose sawdust goes out next. */
  const lotsLeft = async () => (await getDocs(query(collection(db, `${base}/lots`), where('kg', '>', 0)))).docs.map((d) => toLot({ ...d.data(), id: d.id }));
  /** The lots as they were before these entries, also the ones that are used up. */
  async function lotsWithout(entries: DocumentData[]): Promise<Lot[]> {
    const lots = new Map((await lotsLeft()).map((lot) => [lot.id, lot]));
    for (const entry of entries) for (const [id, delta] of Object.entries((entry.effects?.lots ?? {}) as Record<string, LotDelta>)) {
      const lot = lots.get(id) ?? toLot({ ...(await getDoc(at(`lots/${id}`))).data(), id });
      lots.set(id, { ...lot, kg: lot.kg - delta.kg, cost: lot.cost - delta.cost });
    }
    return [...lots.values()];
  }

  /** The stock in that is changed, when it can be. */
  async function stockInBefore({ warehouseId, pickups }: StockInDraft, id: string) {
    const ref = at(`entries/${id}`);
    const saved = (await getDoc(ref)).data({ serverTimestamps: 'estimate' });
    if (!saved || saved.status === 'Cancelled') throw new UserError('This entry was cancelled.');
    const entry = toEntry({ ...saved, id });
    const from = warehouses.find((w) => w.id === entry.warehouseId);
    rules.checkChange(entry, from, warehouseId === entry.warehouseId ? sum(pickups, (p) => p.kg) : 0, await lotsLeft(), Object.keys(saved.effects?.lots ?? {}));
    return { ref, saved, entry };
  }
  /** Only the photos it did not have yet are counted and sent, and its lots keep the turn of the first one. */
  const inPlaceOf = (p: Posting, { saved, entry }: Awaited<ReturnType<typeof stockInBefore>>): Posting => ({
    ...p, photos: p.photos.filter((photo) => !entry.photos.includes(photo)), firstSaved: firstSaved(saved), payload: { ...p.payload, photos: p.photos, firstSaved: firstSaved(saved) },
  });

  /** Another business of this owner, with what its warehouses hold. Only the owner of both may write in both. */
  async function ownBooks(businessId: string): Promise<Books> {
    const role = (await getDoc(doc(db, `businesses/${businessId}/staff/${me.uid}`)).catch(() => undefined))?.data()?.role;
    if (role !== 'Owner') throw new UserError('Only the owner of both businesses can do this.');
    const stores = await getDocs(collection(db, `businesses/${businessId}/warehouses`));
    return createBooks({ bid: businessId, me, warehouses: stores.docs.map((d) => toWarehouse({ ...d.data(), id: d.id })), isWorkshop: () => false });
  }
  /** New people for whoever sold and is not saved yet, in the same batch as what they sold, so the two arrive together even offline. */
  function addSellers(batch: WriteBatch, added: Person[]) {
    const refs = new Map(added.map((p) => [p.id, at(`people/${p.id}`)]));
    for (const p of added) batch.set(refs.get(p.id)!, { ...personFields(p), balance: 0, createdAt: serverTimestamp() });
    return refs;
  }
  /** The same event in two businesses: each entry knows the other, so cancelling or changing one does both. */
  function writeBoth(batch: WriteBatch, own: Posting, theirs: Posting, there: Books) {
    const [entry, other] = [fresh('entries'), there.fresh('entries')];
    there.addPosting(batch, { ...theirs, payload: { ...theirs.payload, mirror: { businessId: bid, entryId: entry.id } } }, undefined, other);
    return addPosting(batch, { ...own, payload: { ...own.payload, mirror: { businessId: there.bid, entryId: other.id } } }, undefined, entry);
  }
  /** The other business's half of these entries, ready to be taken back. */
  async function mirrorsOf(entries: DocumentData[]) {
    const found = await Promise.all(entries.filter((e) => e.mirror).map(async ({ mirror }) => {
      const there = await ownBooks(mirror.businessId);
      const ref = there.at(`entries/${mirror.entryId}`);
      return { there, ref, saved: (await getDoc(ref)).data() };
    }));
    return (batch: WriteBatch, reason: string, replaced = false) => {
      for (const { there, ref, saved } of found) {
        if (!saved || saved.status === 'Cancelled') continue;
        there.takeBack(batch, ref, saved, reason, replaced);
        if (saved.kind === 'Truck') batch.update(there.at(`trucks/${saved.refId}`), { cancelled: true });
      }
    };
  }

  /** Saves a truck with everything that comes with it: a new seller, the purchase, the sale, the shares and the rates. */
  function writeTruck(batch: WriteBatch, saved: Truck, added: Person[], from: Warehouse | null, photos: string[], taken: Taken, old?: Truck) {
    const refs = addSellers(batch, added);
    const known = new Map([...byId, ...added.map((p) => [p.id, p] as const)]);
    if (saved.pickups.length) addPosting(batch, rules.stockIn(rules.purchaseOf(saved), known, null, kgPerMunn, saved), refs);
    const posting = rules.truck(saved, known, from, taken);
    const entryId = addPosting(batch, { ...posting, exact: posting.exact || old?.warehouseId === saved.warehouseId, photos, payload: { ...posting.payload, photos: saved.photos } });
    keepRates(batch, rules.newRates(saved, byId, old), saved.day, entryId);
    if (saved.pickups.length && hasPartner(saved)) keepInsideRate(batch, saved.insideRate);
    const buyerId = firstBuyer(saved);
    if (buyerId && saved.serial > (byId.get(buyerId)?.trucks ?? 0)) batch.update(personDoc(buyerId), { trucks: saved.serial });
    return entryId;
  }

  /** Takes back the old entries and posts the new ones in one batch, so stock and balances never count both. */
  async function changeTruck(draft: TruckDraft, id: string, into: Warehouse | null, added: Person[]) {
    const ref = at(`trucks/${id}`);
    const old = toTruck({ ...(await getDoc(ref)).data(), id });
    const entries = await entriesOf(id);
    if (!entries.length) throw new UserError('This truck was cancelled.');
    if (old.soldTo) throw new UserError('Cancel this sale and save it again.');
    rules.checkOpen(old);
    rules.checkOut(old);
    // What the old entry took out of this warehouse is back before the new one leaves.
    const from = into && old.warehouseId === into.id ? withTruck(into, old) : into;
    const taken = from ? take(await lotsWithout(entries.map((e) => e.data())), from, stockKg(draft)) : noneTaken;
    const saved = { ...rules.changedTruck(old, draft, from, taken.parts), serial: await numberFor(draft, old) };
    const batch = writeBatch(db);
    for (const entry of entries) takeBack(batch, entry.ref, entry.data(), 'Truck changed', true);
    const entryId = writeTruck(batch, saved, added, from, draft.slipPhotos, taken, old);
    batch.update(ref, truckFields(saved));
    await commit(batch);
    keepNumbers();
    return { truck: saved, entryId };
  }

  /** The numbers its trucks do not have saved yet, as they were last read. */
  let missing = new Map<string, number>();
  /** Every truck with its number, newest saved first. */
  async function allTrucks(): Promise<Truck[]> {
    const trucks = (await getDocs(query(collection(db, `${base}/trucks`), orderBy('createdAt', 'desc')))).docs.map((d) => toTruck({ ...d.data(), id: d.id }));
    missing = missingNumbers(trucks);
    return numbered(trucks);
  }
  const truckNow = async (id: string) => withNumber(toTruck({ ...(await getDoc(at(`trucks/${id}`))).data(), id }), await allTrucks());
  /** Which of his trucks it is. Sent to someone else after all, it is one of theirs. */
  async function numberFor(draft: TruckDraft, old?: Truck) {
    const trucks = await allTrucks();
    const buyerId = draft.drops[0]?.buyerId ?? '';
    const before = old && firstBuyer(old) === buyerId ? withNumber(old, trucks).serial : 0;
    return before || nextNumber(trucks, buyerId, byId.get(buyerId)?.trucks ?? 0);
  }
  /** Saves the numbers that trucks from before did not have yet, or that two phones gave twice. Every reader works out the same ones, so until then nothing looks different. */
  function keepNumbers() {
    const numbers = [...missing];
    for (let i = 0; i < numbers.length; i += 400) {
      const batch = writeBatch(db);
      for (const [id, serial] of numbers.slice(i, i + 400)) batch.update(at(`trucks/${id}`), { serial });
      void commit(batch).catch(() => undefined);
    }
  }
  /** Takes back the sale of a truck and posts it again as `next`. It carries the same sawdust, so the stock and what was bought for it stay. */
  async function saveAgain(batch: WriteBatch, old: Truck, next: Truck) {
    const sales = (await entriesOf(old.id)).filter((entry) => entry.data().kind === 'Truck');
    if (!sales.length) throw new UserError('This truck was cancelled.');
    const from = isStraight(old) ? null : withTruck(warehouse(old.warehouseId), old);
    const posting = rules.truck(next, byId, from);
    for (const sale of sales) takeBack(batch, sale.ref, sale.data(), 'Truck changed', true);
    // The photos were sent with the first one. At what it cost when it left, or each time this is done the average of what stayed would move a little.
    addPosting(batch, { ...posting, exact: true, lots: Object.assign({}, ...sales.map((sale) => sale.data().effects?.lots ?? {})), photos: [], payload: { ...posting.payload, photos: next.photos } });
    batch.update(at(`trucks/${old.id}`), truckFields(next));
  }
  /** The truck is out again: what came back goes out of the stock, and the buyer has his whole bill. */
  async function undoReturn(ref: DocumentReference, saved: DocumentData, reason: string) {
    const old = await truckNow(saved.refId);
    const next = rules.notReturned(old, warehouses.find((w) => w.id === old.returned?.warehouseId));
    const batch = writeBatch(db);
    takeBack(batch, ref, saved, reason);
    await saveAgain(batch, old, next);
    await commit(batch);
  }
  /** Money of a completed order stays as it is. */
  async function checkMoney(saved: DocumentData, id: string) {
    if (saved.kind === 'MoneyIn') rules.checkPayment(toEntry({ ...saved, id }), await allTrucks());
  }

  /** A payment to or from another business of yours is saved in both. */
  async function pay(batch: WriteBatch, p: Posting, draft: PaymentDraft) {
    const them = person(draft.personId);
    const other = ownBusinessId(them);
    if (!other) return addPosting(batch, p);
    const here = ownBusiness(bid, businessName, them.type === 'Buyer' ? 'Other' : 'Buyer', '', 0);
    return writeBoth(batch, p, rules.payment(rules.mirrored(draft, bid), here), await ownBooks(other));
  }

  async function changePayment(draft: PaymentDraft, id: string) {
    const ref = at(`entries/${id}`);
    const old = (await getDoc(ref)).data();
    if (!old || old.status === 'Cancelled') throw new UserError('This entry was cancelled.');
    await checkMoney(old, id);
    const posting = rules.payment(draft, person(draft.personId));
    const had = (old.photos ?? []) as string[];
    const batch = writeBatch(db);
    takeBack(batch, ref, old, 'Payment changed', true);
    (await mirrorsOf([old]))(batch, 'Payment changed', true);
    const entryId = await pay(batch, { ...posting, refId: old.refId ?? null, photos: draft.photos.filter((photo) => !had.includes(photo)), payload: { ...posting.payload, photos: draft.photos } }, draft);
    await commit(batch);
    return entryId;
  }

  const one = async (write: (batch: WriteBatch) => void) => { const batch = writeBatch(db); write(batch); await commit(batch); };

  return {
    base,
    async saveStockIn(typed: StockInDraft) {
      const into = warehouse(typed.warehouseId);
      const old = typed.changes ? await stockInBefore(typed, typed.changes) : undefined;
      const { draft, added } = rules.resolveSellers(typed, people, into, () => fresh('people').id);
      const posting = rules.stockIn(draft, new Map([...byId, ...added.map((p) => [p.id, p] as const)]), into, kgPerMunn, undefined, old?.entry);
      const batch = writeBatch(db);
      const refs = addSellers(batch, added);
      const id = addPosting(batch, old ? inPlaceOf(posting, old) : posting, refs);
      keepRates(batch, rules.newRates(draft, byId, old?.entry), draft.day, id);
      // Both in one batch, so stock and balances never count both. The new one first: then the average is worked out over all that is there.
      if (old) takeBack(batch, old.ref, old.saved, 'Stock in changed', true);
      await commit(batch);
      return id;
    },

    async sendTruck(typed: TruckDraft): Promise<{ truck: Truck; entryId: string }> {
      const from = isStraight(typed) ? null : warehouse(typed.warehouseId);
      const { draft, added } = rules.resolveSellers(typed, people, from ?? warehouses[0] ?? blankWarehouse, () => fresh('people').id);
      if (draft.id) return changeTruck(draft, draft.id, from, added);
      const ref = fresh('trucks');
      const taken = from ? take(await lotsLeft(), from, stockKg(draft)) : noneTaken;
      const saved = { ...rules.newTruck(ref.id, draft, from, timeNow(), taken.parts), serial: await numberFor(draft) };
      const batch = writeBatch(db);
      const entryId = writeTruck(batch, saved, added, from, saved.photos, taken);
      batch.set(ref, { ...truckFields(saved), createdAt: serverTimestamp() });
      await commit(batch);
      keepNumbers();
      return { truck: saved, entryId };
    },

    /** Sells stock to another business of yours: sold here and bought there, in one save. */
    async sellStock(draft: SaleDraft): Promise<{ truck: Truck; entryId: string }> {
      const from = warehouse(draft.warehouseId);
      const there = await ownBooks(draft.toBusinessId);
      const into = there.warehouses.find((w) => w.id === draft.toWarehouseId);
      if (!into) throw new UserError('Choose a warehouse', 'toWarehouseId');
      const taken = take(await lotsLeft(), from, draft.kg);
      const ref = fresh('trucks');
      const saved = rules.sale(ref.id, draft, from, taken, timeNow());
      const buyer = ownBusiness(draft.toBusinessId, draft.toBusinessName, 'Buyer', from.cityId, draft.rate);
      const seller = ownBusiness(bid, businessName, 'Other', into.cityId, draft.rate);
      const sold = rules.truck(saved, new Map([...byId, [buyer.id, buyer]]), from, taken);
      const bought = rules.stockIn(rules.saleAsStockIn(draft, bid, businessName), new Map([[seller.id, seller]]), into, kgPerMunn);
      let entryId = '';
      await one((batch) => {
        // The person who stands for the other business is there from the first sale on. The balance only moves with the entries.
        for (const [books, p] of [[personDoc(buyer.id), buyer], [there.personDoc(seller.id), seller]] as const)
          batch.set(books, { ...nameFields(p.names), type: p.type, cityId: p.cityId, rate: p.rate, balance: increment(0), createdAt: serverTimestamp() }, { merge: true });
        entryId = writeBoth(batch, sold, bought, there);
        batch.set(ref, { ...truckFields(saved), createdAt: serverTimestamp() });
      });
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

    /** The truck reached the factory: what each buyer weighed changes his bill, and with it the profit and the shares. */
    async saveFactoryWeight(truckId: string, weights: DropWeight[]) {
      const old = await truckNow(truckId);
      const batch = writeBatch(db);
      await saveAgain(batch, old, rules.reached(old, weights));
      await commit(batch);
    },
    /** Finishes the order: each buyer pays `nets`, what is still missing of it is taken now, and the rest is let go. */
    async completeTruck(truckId: string, nets: number[], method: PayMethod) {
      const old = await truckNow(truckId);
      const paid = paidDrops(await allTrucks(), (id) => byId.get(id)?.balance ?? 0).get(truckId);
      if (!paid) throw new UserError('This truck was cancelled.');
      const { truck, now } = rules.completed(old, nets, paid);
      const batch = writeBatch(db);
      // What he gives now is money of today, so it is an entry of its own and not a part of the sale.
      const payments: string[] = [];
      for (const [i, amount] of now.entries()) {
        if (amount <= 0) continue;
        const draft: PaymentDraft = { personId: old.drops[i]!.buyerId, moneyIn: true, amount, method, isAdvance: false, photos: [], day: today() };
        payments.push(await pay(batch, rules.payment(draft, person(draft.personId)), draft));
      }
      await saveAgain(batch, old, { ...truck, completed: { ...truck.completed!, payments } });
      await commit(batch);
    },
    /** The truck came back with `backs` kg of each drop, which go into this warehouse as your own stock. */
    async returnTruck(truckId: string, backs: number[], rent: number, warehouseId: string, byBuyer = false) {
      const old = await truckNow(truckId);
      const into = warehouse(warehouseId);
      const next = rules.returned(old, backs, rent, into.id, byBuyer);
      const batch = writeBatch(db);
      await saveAgain(batch, old, next);
      addPosting(batch, rules.cameBack(next, byId, into));
      await commit(batch);
    },
    /** Only the owner sees the button for it. */
    async reopenTruck(truckId: string) {
      const old = await truckNow(truckId);
      const batch = writeBatch(db);
      await saveAgain(batch, old, rules.reopened(old));
      await commit(batch);
    },

    async addTruckPhotos(truckId: string, photos: string[]) {
      await one((batch) => {
        batch.update(at(`trucks/${truckId}`), { photos: arrayUnion(...photos) });
        batch.update(business, { photoCount: increment(photos.length) });
        putPhotos(batch, base, photos);
      });
    },

    async savePayment(draft: PaymentDraft) {
      if (draft.changes) return changePayment(draft, draft.changes);
      const batch = writeBatch(db);
      const id = await pay(batch, rules.payment(draft, person(draft.personId)), draft);
      await commit(batch);
      return id;
    },
    payWages: async (personId: string, fromAdvance: number, cash: number) => post(rules.wages(person(personId), fromAdvance, cash)),
    saveExpense: async (draft: ExpenseDraft, typeName: string, paidToId: string) => post(rules.expense(draft, typeName, byId.get(paidToId))),
    async moveStock(fromId: string, toId: string, kg: number, truckNumber: string, cost: number, photos: string[]) {
      const from = warehouse(fromId, 'fromId');
      return post(rules.move(from, warehouse(toId, 'toId'), kg, truckNumber, cost, photos, take(await lotsLeft(), from, kg)));
    },

    async correctStock(warehouseId: string, countedKg: number, reason: string, photos: string[]) {
      const w = warehouse(warehouseId);
      const batch = writeBatch(db);
      addPosting(batch, rules.correction(w, countedKg, reason, photos));
      logChange(batch, `Stock · ${w.name}`, 'Edited', { from: `${munn(w.stockKg)} munn`, to: `${munn(countedKg)} munn` });
      await commit(batch);
    },

    async cancelEntry(entry: Entry, reason: string) {
      if (!reason.trim()) throw new UserError('Choose or type a reason', 'reason');
      const ref = at(`entries/${entry.id}`);
      const saved: DocumentData | undefined = (await getDoc(ref)).data();
      if (!saved) throw new UserError('This entry was not found.');
      if (saved.status === 'Cancelled') return;
      if (saved.returned === true) return undoReturn(ref, saved, reason);
      // A truck, what was bought for it and what came back of it are cancelled together.
      const ofTruck = Boolean(saved.refId) && TRUCK_KINDS.includes(saved.kind);
      if (ofTruck) {
        const truck = await truckNow(saved.refId);
        rules.checkOpen(truck);
        rules.checkStillThere(truck, warehouses.find((w) => w.id === truck.returned?.warehouseId));
      } else await checkMoney(saved, entry.id);
      const together = ofTruck ? await entriesOf(saved.refId) : [];
      const takeBackMirrors = await mirrorsOf(together.length ? together.map((e) => e.data()) : [saved]);
      await one((batch) => {
        takeBackMirrors(batch, reason);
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
          photo: w.photo, name: w.name.trim(), cityId: w.cityId, address: w.address, inCharge: w.inCharge, rent: w.rent, capacityKg: w.capacityKg,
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
