import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmModal, Modal } from '.';

function SettingsModal({ children }: { children?: React.ReactNode }) {
  return (
    <Modal
      title="Settings"
      component={({ open }) => <button onClick={open}>Open settings</button>}
      footer={(close) => <button onClick={close}>Done</button>}
    >
      <input aria-label="Name" />
      {children}
    </Modal>
  );
}

const dialogGone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('Modal (withOverlay + OverlayPanel)', () => {
  it('opens from its trigger, locks page scroll and moves focus into the dialog', async () => {
    const user = userEvent.setup();
    render(<SettingsModal />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open settings' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<SettingsModal />);
    await user.click(screen.getByRole('button', { name: 'Open settings' }));

    await user.tab();
    expect(screen.getByRole('button', { name: 'Close modal' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close modal' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus();
  });

  it('closes on Escape, restores scroll and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<SettingsModal />);
    const trigger = screen.getByRole('button', { name: 'Open settings' });
    await user.click(trigger);

    await user.keyboard('{Escape}');

    expect(trigger).toHaveFocus();
    await dialogGone();
    expect(document.body.style.overflow).toBe('');
  });

  it('leaves focus on autoFocus content and still returns it to the trigger on close', async () => {
    const user = userEvent.setup();
    render(
      <Modal title="Rename" component={({ open }) => <button onClick={open}>Rename</button>}>
        <input aria-label="New name" autoFocus />
      </Modal>,
    );
    const trigger = screen.getByRole('button', { name: 'Rename' });

    await user.click(trigger);
    expect(screen.getByRole('textbox', { name: 'New name' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('closes on a backdrop click but not on a click inside the panel', async () => {
    const user = userEvent.setup();
    render(<SettingsModal />);
    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    const dialog = screen.getByRole('dialog');

    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    expect(dialog).toBeInTheDocument();

    await user.click(dialog.parentElement!);
    await dialogGone();
  });

  it('closes from the header button and from a footer that receives close', async () => {
    const user = userEvent.setup();
    render(<SettingsModal />);

    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    await user.click(screen.getByRole('button', { name: 'Close modal' }));
    await dialogGone();

    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await dialogGone();
  });

  it('Escape closes only the topmost of two stacked overlays', async () => {
    const user = userEvent.setup();
    render(
      <SettingsModal>
        <ConfirmModal
          title="Discard changes?"
          description="Unsaved edits will be lost."
          onConfirm={() => {}}
          component={({ open }) => <button onClick={open}>Discard</button>}
        />
      </SettingsModal>,
    );
    await user.click(screen.getByRole('button', { name: 'Open settings' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
  });
});

describe('ConfirmModal', () => {
  it('calls onConfirm once and closes; cancel does not confirm', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmModal
        title="Publish?"
        description="This goes live."
        confirmText="Publish"
        onConfirm={onConfirm}
        component={({ open }) => <button onClick={open}>Open</button>}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await dialogGone();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await dialogGone();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('shows the confirm button as busy and blocks both buttons while confirming', async () => {
    const user = userEvent.setup();
    render(
      <ConfirmModal
        title="Publish?"
        description="This goes live."
        isConfirming
        onConfirm={() => {}}
        component={({ open }) => <button onClick={open}>Open</button>}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));
    const confirm = screen.getByRole('button', { name: 'Processing...' });
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    expect(confirm).toHaveClass('btn', 'btn-primary');
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
