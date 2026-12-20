import { describe, expect, it } from 'vitest';
import { parseLogin } from './login_id';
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
