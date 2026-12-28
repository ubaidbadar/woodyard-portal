import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { nameFields } from '../../data/names';
import type { Save } from '../../hooks/useSave';
import { flip } from '../../utils/flip';
import { PhoneField, SaveButton, SaveError } from './basics';
import ChooseBox from './choose_box';

const form = (part: Partial<Save>): Save => ({ busy: false, error: undefined, errorOf: () => undefined, save: vi.fn(), clear: vi.fn(), wrongNow: undefined, ...part });

describe('parts every form shares', () => {
  it('a mistake shows above the button, unless its own box shows it', () => {
    const nameIsWrong = form({ error: 'Type a name', errorOf: (field) => (field === 'name' ? 'Type a name' : undefined) });
    const { rerender } = render(<SaveError form={nameIsWrong} boxes={['name']} />);
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(<SaveError form={nameIsWrong} boxes={['city']} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Type a name');
    rerender(<SaveError form={form({})} />);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('the save button waits while saving, or when there is nothing to save', () => {
    const { rerender } = render(<SaveButton form={form({})}>Save</SaveButton>);
    expect(screen.getByRole('button')).toBeEnabled();
    rerender(<SaveButton form={form({ busy: true })}>Save</SaveButton>);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    rerender(<SaveButton form={form({})} off>Save</SaveButton>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('a choose box says what is chosen and what is wrong, and opens its list', () => {
    const open = vi.fn();
    const { rerender } = render(<ChooseBox label="City" text="" placeholder="Choose the city" error="Choose the city first" onClick={open} />);
    const box = screen.getByRole('button', { name: 'City: Choose the city' });
    expect(box).toBeInvalid();
    expect(box).toHaveAccessibleDescription('Choose the city first');
    fireEvent.click(box);
    expect(open).toHaveBeenCalledOnce();
    rerender(<ChooseBox label="City" text="Lahore" onClick={open} />);
    expect(screen.getByRole('button', { name: 'City: Lahore' })).toBeValid();
  });

  it('every phone box has the number keys and the same example', () => {
    render(<PhoneField value="" onText={() => {}} />);
    expect(screen.getByLabelText('Phone')).toHaveAttribute('type', 'tel');
    expect(screen.getByLabelText('Phone')).toHaveAttribute('placeholder', '0300 1234567');
  });

  it('flip adds and takes out, and a name is always saved the same way', () => {
    expect(flip(['a'], 'b')).toEqual(['a', 'b']);
    expect(flip(['a', 'b'], 'a')).toEqual(['b']);
    expect(nameFields({ en: ' Lahore ', ur: 'لاہور' })).toEqual({ name: 'Lahore', urdu: 'لاہور', nameLower: 'lahore' });
    expect(nameFields({ en: ' ', ur: 'قصور' }).nameLower).toBe('قصور');
  });
});
