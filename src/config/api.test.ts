import { afterEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import api from './api';
const auth = vi.hoisted(() => ({ token: null as string | null }));
vi.mock('../auth/session', () => ({
  getToken: async () => auth.token,
  logout: async () => { auth.token = null; },
}));

const respond = (config: InternalAxiosRequestConfig, status: number): AxiosResponse => ({
  data: {},
  status,
  statusText: '',
  headers: {},
  config,
});

describe('api client', () => {
  afterEach(() => { auth.token = null; });

  it('sends the bearer token only when signed in', async () => {
    const seen: (string | undefined)[] = [];
    api.defaults.adapter = async (config) => {
      seen.push(config.headers.Authorization as string | undefined);
      return respond(config, 200);
    };

    await api.get('/ping');
    auth.token = 'tok';
    await api.get('/ping');

    expect(seen).toEqual([undefined, 'Bearer tok']);
  });

  it('signs out on 401 and still rejects', async () => {
    auth.token = 'tok';
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, respond(config, 401));
    };

    await expect(api.get('/me')).rejects.toThrow('Unauthorized');
    expect(auth.token).toBeNull();
  });

  it('keeps the session on other errors', async () => {
    auth.token = 'tok';
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Server error', 'ERR_BAD_RESPONSE', config, null, respond(config, 500));
    };

    await expect(api.get('/me')).rejects.toThrow('Server error');
    expect(auth.token).toBe('tok');
  });
});
