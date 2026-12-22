import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Modal } from '../ui';

const nested = <Modal title="First" component={({ open }) => <button onClick={open}>Open first</button>}>
  <Modal title="Second" component={({ open }) => <button onClick={open}>Open second</button>}>Inside</Modal>
</Modal>;

it('Back closes the top pop-up only and stays on the page', async () => {
  const type = userEvent.setup();
  const address = window.location.href;
  render(nested);
  await type.click(screen.getByRole('button', { name: 'Open first' }));
  await type.click(await screen.findByRole('button', { name: 'Open second' }));
  expect(await screen.findByRole('dialog', { name: 'Second' })).toBeInTheDocument();
  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Second' })).not.toBeInTheDocument());
  expect(screen.getByRole('dialog', { name: 'First' })).toBeInTheDocument();
  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(window.location.href).toBe(address);
});

it('closing it with Escape takes its history entry out again', async () => {
  const type = userEvent.setup();
  window.history.replaceState({ page: 1 }, '');
  render(nested);
  await type.click(screen.getByRole('button', { name: 'Open first' }));
  expect(window.history.state).toMatchObject({ page: 1, overlay: expect.any(String) as string });
  await type.keyboard('{Escape}');
  await waitFor(() => expect(window.history.state).toEqual({ page: 1 }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
