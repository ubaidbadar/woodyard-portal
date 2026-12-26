/**
 * A small in-memory Firestore with the calls this portal uses. Tests save through the real code and read the result;
 * `yarn dev --mode demo` shows every page with sample records and no Firebase project.
 */
type Data = Record<string, unknown>;
type Listener = () => void;
class Op { constructor(readonly kind: 'add' | 'union' | 'remove' | 'time' | 'delete', readonly value?: unknown) {} }
class FakeTime { constructor(readonly ms: number) {} toDate() { return new Date(this.ms); } }
export class Bytes {
  constructor(private readonly bytes: Uint8Array) {}
  static fromUint8Array(bytes: Uint8Array) { return new Bytes(bytes); }
  toUint8Array() { return this.bytes; }
}

let docs = new Map<string, Data>();
let clock = 0;
let ids = 0;
const listeners = new Set<Listener>();
/** How long the "server" takes, in ms. With a delay the copy also behaves like the real one: see `onSnapshot`. */
let delay = 0;
export const slowFake = (ms: number) => { delay = ms; };
const wait = () => new Promise<void>((resolve) => { if (delay) setTimeout(resolve, delay); else resolve(); });
/** Businesses saved here but not on the server yet. The rules refuse to read them, because nobody is a member there. */
const unsaved = new Set<string>();
const businessOf = (path: string) => /^businesses\/([^/]+)/.exec(path)?.[1];
/** Documents this browser has already; they are answered at once. */
const cached = new Set<string>();
export const resetFake = () => { docs = new Map(); listeners.clear(); delay = 0; unsaved.clear(); cached.clear(); };
export const seedFake = (path: string, data: Data) => docs.set(path, data);
export const readFake = (path: string) => docs.get(path);
export const pathsFake = (prefix: string) => [...docs.keys()].filter((path) => path.startsWith(prefix));

const isPlain = (v: unknown): v is Data => typeof v === 'object' && v !== null && Object.getPrototypeOf(v) === Object.prototype;
/** Without the fields that were deleted. */
const kept = (data: Data): Data => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
function apply(old: unknown, next: unknown, merge: boolean): unknown {
  if (next instanceof Op) {
    const list = Array.isArray(old) ? old : [];
    if (next.kind === 'add') return (typeof old === 'number' ? old : 0) + (next.value as number);
    if (next.kind === 'delete') return undefined;
    if (next.kind === 'time') return new FakeTime(Date.now() + ++clock);
    const items = next.value as unknown[];
    return next.kind === 'union' ? [...list, ...items.filter((i) => !list.includes(i))] : list.filter((i) => !items.includes(i));
  }
  if (!isPlain(next)) return next;
  const out: Data = merge && isPlain(old) ? { ...old } : {};
  for (const [key, value] of Object.entries(next)) out[key] = apply(isPlain(old) ? old[key] : undefined, value, merge);
  return kept(out);
}
interface Ref { type: 'document' | 'collection'; path: string; id: string }
interface Rule { field?: string; op?: string; value?: unknown; desc?: boolean; count?: number; type: 'where' | 'orderBy' | 'limit' }
interface Query extends Ref { rules?: Rule[] }
const ref = (type: Ref['type'], path: string): Ref => ({ type, path, id: path.split('/').at(-1)! });
const NAME = '__name__';
const plain = (v: unknown) => (v instanceof FakeTime ? v.ms : v as number | string);
const snap = (path: string) => ({ id: path.split('/').at(-1)!, ref: ref('document', path), exists: () => docs.has(path), data: () => docs.get(path), metadata: { fromCache: false } });
function run(q: Query) {
  const depth = q.path.split('/').length + 1;
  let rows = [...docs.keys()].filter((p) => p.startsWith(q.path + '/') && p.split('/').length === depth).map(snap);
  const get = (row: ReturnType<typeof snap>, field: string) => (field === NAME ? row.id : row.data()?.[field]);
  for (const rule of q.rules ?? []) {
    if (rule.type === 'where') rows = rows.filter((row) => {
      const v = get(row, rule.field!);
      if (rule.op === 'array-contains') return Array.isArray(v) && v.includes(rule.value);
      if (v === undefined) return false;
      return rule.op === '==' ? v === rule.value : rule.op === '>' ? plain(v) > plain(rule.value) : rule.op === '>=' ? plain(v) >= plain(rule.value) : plain(v) <= plain(rule.value);
    });
    if (rule.type === 'orderBy') rows = rows.filter((row) => get(row, rule.field!) !== undefined).sort((a, b) => {
      const [x, y] = [plain(get(a, rule.field!)), plain(get(b, rule.field!))];
      return (x < y ? -1 : x > y ? 1 : 0) * (rule.desc ? -1 : 1);
    });
    if (rule.type === 'limit') rows = rows.slice(0, rule.count);
  }
  return { docs: rows, empty: !rows.length, size: rows.length };
}

export const initializeFirestore = () => ({});
export const getFirestore = () => ({});
export const persistentLocalCache = () => ({});
export const persistentMultipleTabManager = () => ({});
export const doc = (parent: Partial<Ref>, first?: string, ...more: string[]) => docAt(parent, first && [first, ...more].join('/'));
const docAt = (parent: Partial<Ref>, path?: string) => path === undefined ? ref('document', `${parent.path}/new${++ids}`) : ref('document', parent.path ? `${parent.path}/${path}` : path);
export const collection = (_db: unknown, path: string) => ref('collection', path);
export const query = (base: Query, ...rules: Rule[]): Query => ({ ...base, rules: [...(base.rules ?? []), ...rules] });
export const where = (field: string, op: string, value: unknown): Rule => ({ type: 'where', field, op, value });
export const orderBy = (field: string, direction = 'asc'): Rule => ({ type: 'orderBy', field, desc: direction === 'desc' });
export const limit = (count: number): Rule => ({ type: 'limit', count });
export const documentId = () => NAME;
export const increment = (value: number) => new Op('add', value);
export const arrayUnion = (...items: unknown[]) => new Op('union', items);
export const arrayRemove = (...items: unknown[]) => new Op('remove', items);
export const deleteField = () => new Op('delete');
export const serverTimestamp = () => new Op('time');
export const getDoc = async (r: Ref) => { await wait(); cached.add(r.path); return snap(r.path); };
export const getDocs = async (q: Query) => { await wait(); return run(q); };
/** Answers from this browser first when it has something, then from the server; refuses what the rules refuse. */
export function onSnapshot(target: Query, ...args: unknown[]) {
  const [next, fail] = args.filter((arg) => typeof arg === 'function') as ((value: unknown) => void)[];
  let open = false;
  const answer = () => next!(target.type === 'document' ? snap(target.path) : run(target));
  const send = () => { if (open) answer(); };
  const known = () => (target.type === 'document' ? cached.has(target.path) : run(target).docs.some((row) => cached.has(row.ref.path)));
  const business = businessOf(target.path);
  listeners.add(send);
  queueMicrotask(() => { if (listeners.has(send) && (!delay || known())) { open = true; send(); } });
  if (delay) {
    const refused = business && unsaved.has(business);
    setTimeout(() => {
      if (!listeners.has(send)) return;
      if (refused) { listeners.delete(send); fail?.(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })); return; }
      if (target.type === 'document') cached.add(target.path); else run(target).docs.forEach((row) => cached.add(row.ref.path));
      open = true;
      send();
    }, delay);
  }
  return () => listeners.delete(send);
}
/** An update's 'a.b' changes one field inside a map and leaves the others. */
function put(data: Data, [key, ...inside]: string[], value: unknown): Data {
  const old = data[key!];
  return kept({ ...data, [key!]: inside.length ? put((old ?? {}) as Data, inside, value) : apply(old, value, false) }) as Data;
}
export function writeBatch() {
  const writes: Listener[] = [];
  const checks: Listener[] = [];
  const batch = {
    set(r: Ref, data: Data, options?: { merge?: boolean }) { writes.push(() => docs.set(r.path, apply(options?.merge ? docs.get(r.path) : undefined, data, Boolean(options?.merge)) as Data)); return batch; },
    update(r: Ref, data: Data) {
      checks.push(() => { if (!docs.has(r.path) && !created.has(r.path)) throw Object.assign(new Error('No document ' + r.path), { code: 'not-found' }); });
      writes.push(() => { const old = docs.get(r.path) ?? {}; docs.set(r.path, Object.entries(data).reduce((doc, [key, value]) => put(doc, key.split('.'), value), old)); });
      return batch;
    },
    delete(r: Ref) { writes.push(() => docs.delete(r.path)); return batch; },
    async commit() {
      checks.forEach((check) => check());
      const made = delay ? [...created].filter((path) => path.split('/').length === 2 && businessOf(path)).map((path) => businessOf(path)!) : [];
      made.forEach((id) => unsaved.add(id));
      writes.forEach((write) => write());
      created.forEach((path) => cached.add(path));
      listeners.forEach((send) => send());
      await wait();
      made.forEach((id) => unsaved.delete(id));
    },
  };
  const created = new Set<string>();
  const set = batch.set;
  batch.set = (r, data, options) => { created.add(r.path); return set(r, data, options); };
  return batch;
}
export async function setDoc(r: Ref, data: Data, options?: { merge?: boolean }) { await writeBatch().set(r, data, options).commit(); }
export async function updateDoc(r: Ref, data: Data) { await writeBatch().update(r, data).commit(); }
export async function deleteDoc(r: Ref) { await writeBatch().delete(r).commit(); }
export const waitForPendingWrites = async () => {};
export const terminate = async () => {};
