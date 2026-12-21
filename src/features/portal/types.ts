export interface Membership { name?: string; role?: string; detail?: string; kgPerMunn?: number }
export interface Profile { name?: string; businesses?: Record<string, Membership> }
export interface Business { name?: string; ownerUid?: string; kgPerMunn?: number; cash?: number }
export interface Staff { role?: string }
export interface Warehouse { name?: string; city?: string; stockKg?: number; active?: boolean; inCharge?: string }
export interface Person {
  name?: string; type?: string; city?: string; phone?: string; rate?: string;
  advanceGiven?: number; advanceUsed?: number; balance?: number; wagesEarned?: number; wagesSettled?: number;
}
export interface Entry { title?: string; detail?: string; day?: string; time?: string; amount?: number; weightKg?: number; status?: string }
export interface LedgerLine { title?: string; detail?: string; day?: string; change?: number }
export type BusinessChoice = Membership & { id: string };
