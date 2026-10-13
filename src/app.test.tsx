import { describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import axe from 'axe-core';
import App from './app';
import { AuthListener, logout, setAuth } from './auth';
import { toast, ToastContainer } from './ui/toast';

describe('showcase page', () => {
  it('renders every section without console errors under StrictMode', () => {
    const consoleError = vi.spyOn(console, 'error');
    render(
      <StrictMode>
        <ToastContainer />
        <App />
      </StrictMode>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(8);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('has no axe violations (structure, names, roles; contrast is not measurable in jsdom)', async () => {
    render(
      <>
        <ToastContainer />
        <App />
      </>,
    );
    const results = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`)).toEqual([]);
  });
});

describe('AuthListener', () => {
  it('shows a link error once (even under StrictMode) when signed in', () => {
    const error = vi.spyOn(toast, 'error').mockImplementation(() => {});
    setAuth({ id: '1' }, 'tok');
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/?link_error=Access%20denied&platform=x']}>
          <AuthListener />
        </MemoryRouter>
      </StrictMode>,
    );

    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith('Access denied');
    logout();
  });

  it('ignores the params when signed out', () => {
    const error = vi.spyOn(toast, 'error').mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={['/?link_error=Access%20denied']}>
        <AuthListener />
      </MemoryRouter>,
    );
    expect(error).not.toHaveBeenCalled();
  });
});
