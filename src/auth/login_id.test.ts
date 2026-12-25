import { describe, expect, it } from 'vitest';
import { parseLogin, signUpMistakes } from './login_id';
import { isRevokedAccount } from './firebase_error';

describe('WoodYard login conventions', () => {
  it.each(['0300 1234567', '+92 300 1234567', '923001234567', '3001234567'])('normalizes %s', (number) => {
    expect(parseLogin(number)).toEqual({ email: '923001234567@phone.woodyard.app', phone: true });
  });
  it('normalizes email but rejects invalid identifiers', () => {
    expect(parseLogin(' User@Example.com ')).toEqual({ email: 'user@example.com', phone: false });
    expect(parseLogin('invalid')).toBeNull();
  });
  it('does not confuse network outages with revoked accounts', () => {
    expect(isRevokedAccount({ code: 'auth/user-disabled' })).toBe(true);
    expect(isRevokedAccount({ code: 'auth/network-request-failed' })).toBe(false);
  });
});

it('names every mistake of a new account at once', () => {
  expect(Object.values(signUpMistakes({ name: ' ', phone: '0300', email: '', password: '123' })).filter(Boolean)).toHaveLength(4);
  const right = { name: 'Ubaid', phone: '+92 311 111-2223', email: 'ubaid@gmail.com', password: 'secret1' };
  expect(Object.values(signUpMistakes(right)).some(Boolean)).toBe(false);
  expect(signUpMistakes({ ...right, email: 'ubaid@' }).email).toBe('Check the email. It looks like name@gmail.com.');
  expect(signUpMistakes({ ...right, email: '0300 1234567' }).email).toBe('Check the email. It looks like name@gmail.com.');
  expect(signUpMistakes({ ...right, phone: '' }).phone).toBe('Type your phone number.');
});
