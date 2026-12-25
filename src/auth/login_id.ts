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

/** What is wrong with a phone number, or false. */
export const phoneMistake = (text: string) => !parseLogin(text)?.phone && (text.trim() ? 'Check the number. It looks like 0300 1234567.' : 'Type your phone number.');
const emailMistake = (text: string) => { const id = parseLogin(text); return (!id || id.phone) && (text.trim() ? 'Check the email. It looks like name@gmail.com.' : 'Type your email.'); };

export interface SignUp { name: string; phone: string; email: string; password: string }
/** What is still wrong with a new account, for each box. */
export const signUpMistakes = ({ name, phone, email, password }: SignUp) => ({
  name: !name.trim() && 'Type a name',
  phone: phoneMistake(phone),
  email: emailMistake(email),
  password: password.length < 6 && 'At least 6 letters or numbers.',
});
