import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import ThemeButton from './theme_button';
import ThemeRow from './theme_row';

it('one tap goes to dark, the next back to light, and it is kept for the next visit', () => {
  render(<><ThemeButton /><ThemeRow /></>);
  const button = screen.getByRole('button', { name: 'Dark or light' });
  fireEvent.click(button);
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('woodyard-theme')).toBe('dark');
  expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(button);
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('woodyard-theme')).toBe('light');
});
