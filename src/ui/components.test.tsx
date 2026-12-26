import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Avatar,
  Calendar,
  DatePicker,
  DropdownMenu,
  ErrorBoundary,
  Input,
  SegmentedControl,
  Tabs,
  ToastContainer,
  Tooltip,
  toast,
} from '.';

afterEach(() => vi.useRealTimers());

describe('Input', () => {
  it('ties the label and the error message to the control', () => {
    render(<Input label="Email" name="email" error="Required" required />);
    const input = screen.getByLabelText(/Email/);
    expect(input).toBeInvalid();
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription('Required');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('gives two fields with the same name different ids', () => {
    render(
      <>
        <Input label="Billing email" name="email" />
        <Input label="Shipping email" name="email" />
      </>,
    );
    const billing = screen.getByLabelText('Billing email');
    const shipping = screen.getByLabelText('Shipping email');
    expect(billing).not.toBe(shipping);
    expect(billing.id).not.toBe(shipping.id);
  });
});

describe('Tabs', () => {
  const tabs = [
    { id: 'one', label: 'One', content: 'First panel' },
    { id: 'two', label: 'Two', content: 'Second panel' },
    { id: 'three', label: 'Three', content: 'Third panel' },
  ];

  it('selects with a click and with arrow keys, wrapping at the ends', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Tabs tabs={tabs} onChange={onChange} />);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('First panel');

    await user.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Second panel');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Three' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'One' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Third panel');
    expect(onChange).toHaveBeenLastCalledWith('three');
  });

  it('follows the parent when controlled, and renders nothing without tabs', () => {
    const { rerender, container } = render(<Tabs tabs={tabs} activeTabId="two" />);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Second panel');

    rerender(<Tabs tabs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('SegmentedControl', () => {
  it('is a radio group that reports changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SegmentedControl options={['Daily', 'Weekly']} onChange={onChange} aria-label="Period" />);

    expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Weekly' }));
    expect(screen.getByRole('radio', { name: 'Weekly' })).toBeChecked();
    expect(onChange).toHaveBeenCalledWith('Weekly');
  });
});

it('SegmentedControl shows the labels of [value, label] pairs and reports the value', async () => {
  const onChange = vi.fn();
  render(<SegmentedControl aria-label="Money" options={[['in', 'Money in'], ['out', 'Money out']]} value="in" onChange={onChange} />);
  await userEvent.click(screen.getByRole('radio', { name: 'Money out' }));
  expect(onChange).toHaveBeenCalledWith('out');
});

it('SegmentedControl gives a longer word more room and puts the pill under the chosen one', () => {
  const { container } = render(<SegmentedControl fit aria-label="Period" options={['Today', 'Last month']} value="Last month" />);
  // 5 + 3 and 10 + 3 of 21 parts.
  const pill = container.querySelector<HTMLElement>('[aria-hidden]')!;
  expect(parseFloat(pill.style.width)).toBeCloseTo((13 / 21) * 100);
  expect(parseFloat(pill.style.insetInlineStart)).toBeCloseTo((8 / 21) * 100);
});

it('DatePicker is named by its label, says its mistake and stops at the last day', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Date" error="Choose the date" disablePast={false} max={new Date(2026, 11, 19)} selected="2026-12-19" onChange={onChange} />);
  expect(screen.getByText('Choose the date')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Date/ }));
  expect(screen.getByRole('button', { name: /December 20th/ })).toBeDisabled();
});

describe('DropdownMenu', () => {
  const setup = () => {
    const onEdit = vi.fn();
    const onArchive = vi.fn();
    const onDelete = vi.fn();
    render(
      <DropdownMenu
        items={[
          { label: 'Edit', onClick: onEdit },
          { label: 'Archive', onClick: onArchive, disabled: true },
          { label: 'Delete', onClick: onDelete, danger: true },
        ]}
      />,
    );
    return { onEdit, onArchive, onDelete, trigger: screen.getByRole('button', { name: 'More options' }) };
  };

  it('opens with a click and selects an item', async () => {
    const user = userEvent.setup();
    const { onDelete, trigger } = setup();

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('is operable from the keyboard and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    const { onEdit, trigger } = setup();

    trigger.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('never activates a disabled item from the keyboard', async () => {
    const user = userEvent.setup();
    const { onArchive, trigger } = setup();

    trigger.focus();
    await user.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(onArchive).not.toHaveBeenCalled();
  });

  it('closes on Escape and on an outside press', async () => {
    const user = userEvent.setup();
    const { trigger } = setup();

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

describe('Calendar', () => {
  const freezeDate = () => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 17, 12) });

  it('disables past days by default and allows them with disablePast={false}', () => {
    freezeDate();
    const { rerender } = render(<Calendar />);
    expect(screen.getByRole('button', { name: /June 16th, 2026/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /June 17th, 2026/ })).toHaveAttribute('aria-current', 'date');

    rerender(<Calendar disablePast={false} />);
    expect(screen.getByRole('button', { name: /June 16th, 2026/ })).toBeEnabled();
  });

  it('changes month and reports the picked day', () => {
    freezeDate();
    const onSelect = vi.fn();
    render(<Calendar onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('button', { name: 'July 2026' })).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: /July 15th, 2026/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.lastCall?.[0]).toEqual(new Date(2026, 6, 15));
  });

  it('opens the twelve months from the month name, where the arrows move by years', () => {
    freezeDate();
    render(<Calendar disablePast={false} max={new Date(2026, 5, 17)} />);

    fireEvent.click(screen.getByRole('button', { name: 'June 2026' }));
    expect(screen.getByRole('button', { name: 'Jul' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous year' }));
    fireEvent.click(screen.getByRole('button', { name: 'Jul' }));
    expect(screen.getByRole('button', { name: 'July 2025' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /July 15th, 2025/ })).toBeEnabled();
  });

  it('picks a shortcut day in one tap', () => {
    freezeDate();
    const onSelect = vi.fn();
    render(<Calendar onSelect={onSelect} disablePast={false} shortcuts={[{ label: 'Yesterday', date: new Date(2026, 5, 16) }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Yesterday' }));
    expect(onSelect).toHaveBeenCalledWith(new Date(2026, 5, 16));
  });
});

describe('DatePicker', () => {
  const today = () => new Date().toISOString();

  it('opens with focus on the selected day, and picking a day closes it and refocuses the trigger', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker selected={today()} onChange={onChange} />);
    const trigger = screen.getByRole('button', { expanded: false });

    await user.click(trigger);
    const calendar = screen.getByRole('region', { name: 'Calendar' });
    expect(within(calendar).getByRole('button', { pressed: true })).toHaveFocus();

    await user.click(within(calendar).getByRole('button', { name: 'Next month' }));
    await user.click(within(calendar).getByRole('button', { name: /15th/ }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(new Date(onChange.mock.lastCall?.[0]).getDate()).toBe(15);
    expect(screen.queryByRole('region', { name: 'Calendar' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape, and tabbing past its last control returns to the trigger', async () => {
    const user = userEvent.setup();
    render(<DatePicker selected={today()} />);
    const trigger = screen.getByRole('button', { expanded: false });

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Calendar' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    const enabledDays = within(screen.getByRole('region', { name: 'Calendar' }))
      .getAllByRole('button')
      .filter((button) => !(button as HTMLButtonElement).disabled);
    enabledDays.at(-1)!.focus();
    await user.tab();
    expect(screen.queryByRole('region', { name: 'Calendar' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('still moves focus into the calendar when the selected day is in the past', async () => {
    const user = userEvent.setup();
    render(<DatePicker selected={new Date(2020, 0, 15).toISOString()} />);

    await user.click(screen.getByRole('button', { expanded: false }));
    const calendar = screen.getByRole('region', { name: 'Calendar' });
    expect(within(calendar).getByRole('button', { pressed: true })).toBeDisabled();
    expect(calendar).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toBeEnabled();
  });

  it('shows the placeholder for a missing or invalid value', () => {
    render(<DatePicker selected="not-a-date" placeholder="Pick a date" />);
    expect(screen.getByRole('button')).toHaveTextContent('Pick a date');
  });
});

describe('Tooltip', () => {
  it('appears on hover and focus, and is dismissed by Escape or leaving', async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="More info" delay={0}>
        <button>Target</button>
      </Tooltip>,
    );

    await user.hover(screen.getByRole('button', { name: 'Target' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('More info');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.unhover(screen.getByRole('button', { name: 'Target' }));
    await user.tab();
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('toast', () => {
  it('shows a message, lets the user close it, and expires on its own', () => {
    vi.useFakeTimers();
    render(<ToastContainer />);

    act(() => toast.success('Saved'));
    act(() => toast.error('Failed'));
    expect(screen.getByText('Saved')).toBeInTheDocument();

    fireEvent.click(within(screen.getByText('Saved').parentElement!).getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByText('Failed')).not.toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  function Widget({ broken }: { broken: boolean }) {
    if (broken) throw new Error('Widget exploded');
    return <p>Widget fine</p>;
  }

  it('shows a fallback, reports the error, and recovers on reset', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    const { rerender } = render(
      <ErrorBoundary onError={onError}>
        <Widget broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Widget exploded');
    expect(onError).toHaveBeenCalled();
    expect(onError.mock.lastCall?.[0]).toBeInstanceOf(Error);

    rerender(
      <ErrorBoundary onError={onError}>
        <Widget broken={false} />
      </ErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Widget fine')).toBeInTheDocument();
  });

  it('accepts a render-prop fallback', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={({ error }) => <p>Custom: {error.message}</p>}>
        <Widget broken />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Custom: Widget exploded')).toBeInTheDocument();
  });
});

describe('Avatar', () => {
  it('falls back to initials when the image fails, and retries a new src', async () => {
    const { rerender } = render(<Avatar src="/broken.png" alt="Elena" initials="er" />);
    fireEvent.error(screen.getByRole('img', { name: 'Elena' }));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Elena' })).toHaveTextContent('er'));

    rerender(<Avatar src="/other.png" alt="Elena" initials="er" />);
    expect(screen.getByRole('img', { name: 'Elena' })).toHaveAttribute('src', '/other.png');
  });
});

it('SegmentedControl takes a marked-up label, such as a name in another language', () => {
  render(<SegmentedControl small aria-label="Language" options={[['en', 'English'], ['ur', <span key="ur" lang="ur">اردو</span>]]} />);
  expect(screen.getByRole('radio', { name: 'اردو' })).not.toBeChecked();
});
