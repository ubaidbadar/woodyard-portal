// Keep the exact same login convention as the Android LoginId.
export function parseLogin(text: string): { email: string; phone: boolean } | null {
  const value = text.trim();
  if (value.includes('@')) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value) ? { email: value.toLowerCase(), phone: false } : null;
  }
  if (/[a-z]/i.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  const international = digits.startsWith('0092') ? digits.slice(2)
    : digits.startsWith('92') && digits.length === 12 ? digits
    : digits.startsWith('0') && digits.length === 11 ? '92' + digits.slice(1)
    : digits.startsWith('3') && digits.length === 10 ? '92' + digits
    : value.startsWith('+') && digits.length >= 8 && digits.length <= 15 ? digits : null;
  return international ? { email: international + '@phone.woodyard.app', phone: true } : null;
}

/** The private phone email shown the way people type it: "0300 1234567". */
export function showLogin(email: string) {
  const digits = /^(\d+)@phone\.woodyard\.app$/.exec(email)?.[1];
  if (!digits) return email;
  return digits.startsWith('92') && digits.length === 12 ? `0${digits.slice(2, 5)} ${digits.slice(5)}` : '+' + digits;
}
