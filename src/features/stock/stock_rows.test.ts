import { expect, it, vi } from 'vitest';
vi.mock('firebase/firestore', () => import('../../test/fake_firestore'));
vi.mock('../../config/firestore', () => ({ db: {} }));
vi.mock('../../config/firebase', () => ({ firebaseConfigured: false, firebaseAuth: null, requireAuth: () => ({}) }));

import type { Entry, Pickup } from '../../data/model';
import { detailBoxes, savedRows, toShared } from './stock_rows';

it('a stock in that is changed starts with everything as it was saved', () => {
  const pickups: Pickup[] = [
    { workshopId: 'ali', kg: 2410.5, rate: 350, photos: [], paidPart: 500 },
    { workshopId: 'ali', kg: 40, rate: 300, photos: [] },
    { workshopId: 'p7', kg: 1055.2, rate: 480, photos: [], seller: 'Akram', sellerPhone: '0300', partnerId: 'usman', partnerShare: 40 },
    { workshopId: '', kg: 120, rate: 410, photos: [], seller: '', paidCash: true },
  ];
  const rows = savedRows(pickups);
  expect(new Set(rows.map((row) => row.id)).size).toBe(4);
  // A seller who is owed is found again by name when it is saved.
  expect(rows.map((row) => toShared(row, 'Kg', new Map(), pickups))).toEqual(pickups.map((p) => (p.seller === undefined ? p : { ...p, workshopId: '' })));
  const costs = [{ label: 'Food', amount: 300 }, { label: 'Loader rickshaw rent', amount: 1500 }];
  expect(detailBoxes({ costs, note: 'Wet', photos: ['x'] } as Partial<Entry> as Entry)).toEqual({ rent: '1500', note: 'Wet', costs: [costs[0]], photos: ['x'] });
});
