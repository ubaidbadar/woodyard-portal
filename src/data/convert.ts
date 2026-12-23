import { collection, deleteField, doc, getDoc, getDocs, query, serverTimestamp, where, writeBatch, type DocumentData, type DocumentReference } from 'firebase/firestore';
import { db } from '../config/firestore';
import { completeCity, fold, sameNames, toNames, type Names } from './names';

/** Firestore takes 500 writes at once. */
const PER_BATCH = 400;

/**
 * Before December 2026 records held a city's name; now they hold its id. This changes the old ones, once, when the owner
 * opens the business. The app does the same (CityConversion.kt), so new cities get an id made from their name and it does
 * not matter which of the two comes first, or if both run.
 */
export async function convertCities(bid: string, uid: string) {
  const base = `businesses/${bid}`;
  const all = async (name: string) => (await getDocs(collection(db, `${base}/${name}`))).docs;
  const [business, cities, people, workshops, warehouses, staff, months, stockIns] = await Promise.all([
    getDoc(doc(db, base)), all('cities'), all('people'), all('workshops'), all('warehouses'), all('staff'), all('months'),
    getDocs(query(collection(db, `${base}/entries`), where('kind', '==', 'StockIn'))).then((found) => found.docs),
  ]);
  const known: { id: string; names: Names }[] = cities.map((d) => ({ id: d.id, names: { en: String(d.data().name ?? ''), ur: String(d.data().urdu ?? '') } }));
  const writes: [ref: DocumentReference, data: DocumentData, isNew?: boolean][] = [];
  const fields = (names: Names) => ({ name: names.en, urdu: names.ur, nameLower: (names.en || names.ur).toLowerCase() });

  // Well-known cities get their other name too.
  for (const city of cities) {
    if (city.data().urdu !== undefined) continue;
    const found = known.find((one) => one.id === city.id)!;
    found.names = completeCity(toNames(found.names.en));
    writes.push([city.ref, fields(found.names)]);
  }
  /** The id of a city written as a name; '' stays ''. */
  const idOf = (text: unknown) => {
    const names = toNames(typeof text === 'string' ? text : '');
    if (!names.en && !names.ur) return '';
    const saved = known.find((city) => sameNames(city.names, names));
    if (saved) return saved.id;
    const id = 'c-' + fold(names.en || names.ur).replace(/[^\p{L}\p{N}]+/gu, '-');
    const complete = completeCity(names);
    known.push({ id, names: complete });
    writes.push([doc(db, `${base}/cities/${id}`), { ...fields(complete), hidden: false, createdAt: serverTimestamp() }, true]);
    return id;
  };

  const isId = (value: unknown) => known.some((city) => city.id === value);
  for (const item of [business, ...people, ...workshops, ...warehouses]) {
    const { cityId = '', city } = item.data() ?? {};
    // An id that no city has is a name, saved by someone on the staff before this ran.
    if (typeof city !== 'string' && (!cityId || isId(cityId))) continue;
    writes.push([item.ref, { cityId: isId(cityId) ? cityId : idOf(cityId || city), city: deleteField() }]);
  }
  for (const member of staff) {
    const { cities: chosen, warehouses: words } = member.data();
    const old = Array.isArray(chosen) && chosen.some((value) => !isId(value));
    if (old || words !== undefined) writes.push([member.ref, { ...(old && { cities: chosen.map((value: string) => (isId(value) ? value : idOf(value))) }), warehouses: deleteField() }]);
  }
  // Munn bought per city: in the month's totals, and in each entry, which takes its part back when it is cancelled.
  for (const month of months) {
    const byCity = month.data().byCity as Record<string, number> | undefined;
    if (!byCity || Object.keys(byCity).every((key) => key === 'Other' || isId(key))) continue;
    const next: Record<string, number> = {};
    for (const [key, kg] of Object.entries(byCity)) {
      const id = key === 'Other' || isId(key) ? key : idOf(key);
      next[id] = (next[id] ?? 0) + kg;
    }
    writes.push([month.ref, { byCity: next }]);
  }
  for (const entry of stockIns) {
    const { effects } = entry.data() as { effects?: { month?: Record<string, number> } };
    const old = Object.keys(effects?.month ?? {}).filter((key) => key.startsWith('byCity.') && key !== 'byCity.Other' && !isId(key.slice(7)));
    if (!effects?.month || !old.length) continue;
    const next = Object.fromEntries(Object.entries(effects.month).filter(([key]) => !old.includes(key)));
    for (const key of old) next['byCity.' + idOf(key.slice(7))] = effects.month[key]!;
    writes.push([entry.ref, { effects: { ...effects, month: next } }]);
  }

  // The app chooses the office city in new forms from the owner's own list of businesses. First, so a lost connection cannot leave it out.
  const office = business.data()?.city as unknown;
  if (typeof office === 'string') writes.unshift([doc(db, `users/${uid}`), { [`businesses.${bid}.cityId`]: business.data()?.cityId || idOf(office), [`businesses.${bid}.detail`]: '' }]);

  // New cities go first: nothing may point at a city that is not there yet.
  const order = [...writes.filter((write) => write[2]), ...writes.filter((write) => !write[2])];
  for (let start = 0; start < order.length; start += PER_BATCH) {
    const batch = writeBatch(db);
    for (const [ref, data, isNew] of order.slice(start, start + PER_BATCH)) {
      if (isNew) batch.set(ref, data);
      else batch.update(ref, data);
    }
    await batch.commit();
  }
}
