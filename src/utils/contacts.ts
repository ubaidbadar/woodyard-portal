interface ContactPicker { select: (fields: string[]) => Promise<{ name?: string[]; tel?: string[] }[]> }
/** Only phones have this (Chrome on Android); elsewhere the button is left out. */
const picker = () => (navigator as Navigator & { contacts?: ContactPicker }).contacts;

export const canPickContact = () => Boolean(picker()?.select);

/** Opens the phone's own contact list. Null when it is closed without choosing. */
export async function pickContact(): Promise<{ name: string; phone: string } | null> {
  const [contact] = (await picker()?.select(['name', 'tel']).catch(() => [])) ?? [];
  return contact ? { name: contact.name?.[0] ?? '', phone: contact.tel?.[0] ?? '' } : null;
}
