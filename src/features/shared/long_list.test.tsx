import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import LongList from './long_list';

it('shows the first lines and fifty more at a time', () => {
  render(<LongList items={Array.from({ length: 70 }, (_, i) => i)} first={10}>{(i) => <p key={i}>line {i}</p>}</LongList>);
  expect(screen.getAllByText(/^line/)).toHaveLength(10);
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(screen.getAllByText(/^line/)).toHaveLength(60);
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(screen.getAllByText(/^line/)).toHaveLength(70);
  expect(screen.queryByRole('button')).toBeNull();
});
