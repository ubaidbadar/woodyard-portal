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
  expect(Object.values(signUpMistakes({ name: ' ', phone: '0300', password: '123' })).filter(Boolean)).toHaveLength(3);
  expect(Object.values(signUpMistakes({ name: 'Ubaid', phone: '+92 311 111-2223', password: 'secret1' })).some(Boolean)).toBe(false);
  expect(signUpMistakes({ name: 'Ubaid', email: 'ubaid@', password: 'secret1' }).email).toBe('Type an email like name@gmail.com.');
});
