import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Chips from '../ui/chips';

const widths: Record<string, number> = { 'Truck rent': 99, Diesel: 72, 'Tea and food': 119, Repair: 77 };
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('moves a short choice up to a line with room, and leaves the order for the keyboard and a screen reader', () => {
  vi.stubGlobal('ResizeObserver', class { run: () => void; constructor(run: () => void) { this.run = run; } observe() { this.run(); } disconnect() {} });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(280);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) { return { width: widths[this.textContent ?? ''] ?? 0 } as DOMRect; });
  render(<Chips label="Type" options={Object.keys(widths).map((name) => [name, name] as const)} value="" onChange={() => {}} />);
  const chips = screen.getAllByRole('button');
  expect(chips.map((chip) => chip.textContent)).toEqual(['Truck rent', 'Diesel', 'Tea and food', 'Repair']);
  expect([...chips].sort((a, b) => Number(a.style.order) - Number(b.style.order)).map((chip) => chip.textContent)).toEqual(['Truck rent', 'Diesel', 'Repair', 'Tea and food']);
});
