import { Bytes, doc, getDoc, serverTimestamp, type WriteBatch } from 'firebase/firestore';
import { db } from '../config/firestore';
import { UserError } from './model';

/** Pictures chosen here but not saved yet, and pictures already read, by id. */
const waiting = new Map<string, Uint8Array>();
const urls = new Map<string, Promise<string | null>>();

const toUrl = (bytes: Uint8Array) => URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>]));

/** Shrinks a chosen picture like the app: 1280 px JPEG, or a 300 px square for a logo or a face. Returns its id. */
export async function choosePhoto(file: Blob, square = false): Promise<string> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new UserError('Could not read the photo. Choose it again.'); }
  const side = Math.min(bitmap.width, bitmap.height);
  const scale = Math.min(1, square ? 300 / side : 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((square ? side : bitmap.width) * scale);
  canvas.height = Math.round((square ? side : bitmap.height) * scale);
  const left = square ? (bitmap.width - side) / 2 : 0;
  const top = square ? (bitmap.height - side) / 2 : 0;
  canvas.getContext('2d')?.drawImage(bitmap, left, top, square ? side : bitmap.width, square ? side : bitmap.height, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, square ? 'image/webp' : 'image/jpeg', square ? 1 : 0.7));
  if (!blob || blob.size > 700_000) throw new UserError('This photo is too large. Choose another one.');
  const id = 'ph_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  waiting.set(id, bytes);
  urls.set(id, Promise.resolve(toUrl(bytes)));
  return id;
}

/** Puts newly chosen pictures in the same batch as the record. Ids already saved have no bytes here and are skipped. */
export function putPhotos(batch: WriteBatch, base: string, ids: (string | null)[]) {
  const fresh = ids.filter((id): id is string => id !== null && waiting.has(id));
  for (const id of fresh) {
    batch.set(doc(db, `${base}/photos/${id}`), { data: Bytes.fromUint8Array(waiting.get(id)!), createdAt: serverTimestamp() });
    waiting.delete(id);
  }
}

/** One read per picture and visit. */
export function photoUrl(base: string, id: string): Promise<string | null> {
  const known = urls.get(id);
  if (known) return known;
  const loading = getDoc(doc(db, `${base}/photos/${id}`)).then((found) => {
    const data: unknown = found.data()?.data;
    return data && typeof data === 'object' && 'toUint8Array' in data ? toUrl((data as Bytes).toUint8Array()) : null;
  }).catch(() => { urls.delete(id); return null; });
  urls.set(id, loading);
  return loading;
}
