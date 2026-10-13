import { describe, expect, it } from 'vitest';
import { AxiosError, type AxiosResponse } from 'axios';
import getAxiosMessage from './get_axios_message';

const axiosError = (response: Partial<AxiosResponse>, message = 'Request failed') =>
  new AxiosError(message, 'ERR_BAD_RESPONSE', undefined, null, response as AxiosResponse);

describe('getAxiosMessage', () => {
  it('prefers the API message, then its status, then the HTTP status text', () => {
    expect(getAxiosMessage(axiosError({ data: { message: 'Email taken', status: 'fail' } }))).toBe('Email taken');
    expect(getAxiosMessage(axiosError({ data: { status: 'fail' } }))).toBe('fail');
    expect(getAxiosMessage(axiosError({ data: '<html>', statusText: 'Bad Gateway' }))).toBe('Bad Gateway');
  });

  it('falls back to the error message for malformed or missing responses', () => {
    expect(getAxiosMessage(axiosError({ data: null, statusText: '' }, 'timeout of 100ms exceeded'))).toBe(
      'timeout of 100ms exceeded',
    );
    expect(getAxiosMessage(axiosError({ data: { message: 42 }, statusText: '' }, 'Network Error'))).toBe(
      'Network Error',
    );
  });

  it('handles non-axios values', () => {
    expect(getAxiosMessage(new Error('Boom'))).toBe('Boom');
    expect(getAxiosMessage('plain')).toBe('plain');
    expect(getAxiosMessage(undefined)).toBe('Something went wrong!');
    expect(getAxiosMessage({})).toBe('Something went wrong!');
  });
});
