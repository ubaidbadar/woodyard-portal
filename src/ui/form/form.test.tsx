import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import Form, { type FormProps } from '.';
import Input from '../input';

// zod drops keys the schema does not declare, so the named-submit-button field must be part of it.
const schema = z.object({ email: z.email('Enter a valid email'), intent: z.string().optional() });

function LoginForm({ onSubmit }: Pick<FormProps, 'onSubmit'>) {
  return (
    <Form
      schema={schema}
      defaultValues={{ email: '' }}
      onSubmit={onSubmit}
      component={({ register, errors, loading, message, error }) => (
        <>
          <Input label="Email" {...register('email')} error={errors.email?.message as string | undefined} />
          <button type="submit" disabled={loading}>
            {loading ? 'Saving' : 'Save'}
          </button>
          <button type="submit" name="intent" value="draft">
            Save draft
          </button>
          {message && <p role="status">{message}</p>}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    />
  );
}

describe('Form', () => {
  it('shows schema errors on the field and does not submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email'), 'nope');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid data and shows the success message', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<NonNullable<FormProps['onSubmit']>>(({ onSuccess }) => onSuccess('Saved'));
    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email'), 'elena@example.com');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(onSubmit.mock.lastCall?.[0].data).toMatchObject({ email: 'elena@example.com' });
  });

  it('shows a thrown error and a field error set by the handler', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn<NonNullable<FormProps['onSubmit']>>()
      .mockRejectedValueOnce(new Error('Server unavailable'))
      .mockImplementationOnce(({ setError }) => setError('email', 'Already registered'));
    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email'), 'elena@example.com');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Already registered')).toBeInTheDocument();
    expect(screen.queryByText('Server unavailable')).not.toBeInTheDocument();
  });

  it('stays in loading until a handler that reports later calls back', async () => {
    const user = userEvent.setup();
    let finish!: (message: string) => void;
    // Callback style: returns immediately and reports the outcome when the request settles.
    const onSubmit = vi.fn<NonNullable<FormProps['onSubmit']>>(({ onSuccess }) => {
      finish = onSuccess;
    });
    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email'), 'elena@example.com');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('button', { name: 'Saving' })).toBeDisabled();

    act(() => finish('Saved'));
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('records which named submit button was used', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<NonNullable<FormProps['onSubmit']>>();
    render(<LoginForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Email'), 'elena@example.com');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.lastCall?.[0].data).toMatchObject({ intent: 'draft' });
  });
});
