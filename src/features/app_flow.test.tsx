import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('firebase/auth', () => import('../test/fake_auth'));
vi.mock('firebase/app', () => import('../test/fake_auth'));
vi.mock('../config/firestore', () => ({ db: {} }));
vi.mock('../config/firebase', async () => { const { getAuth } = await import('../test/fake_auth'); return { firebaseConfigured: true, firebaseAuth: getAuth(), requireAuth: getAuth }; });

import { format } from 'date-fns';
import type { User } from 'firebase/auth';
import { setLanguage } from '../i18n/language';
import { seedDemo } from '../test/demo_data';
import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import SignedIn from './workspace/signed_in';

// Pages load when they are first opened, which takes longer on a busy machine.
configure({ asyncUtilTimeout: 5000 });

const user = { uid: 'owner', displayName: 'Rehan', email: '923001234567@phone.woodyard.app', providerData: [{ providerId: 'password' }] } as User;
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><SignedIn user={user} /></MemoryRouter>);
const main = () => within(screen.getByRole('main'));
/** What all warehouses hold together. */
const stock = () => pathsFake('businesses/demo/warehouses/').reduce((kg, path) => kg + Number(readFake(path)!.stockKg), 0);

beforeEach(async () => {
  window.scrollTo = vi.fn();
  resetFake();
  await seedDemo();
});

describe('the portal, page by page', () => {
  it('opens the only business and shows its totals', async () => {
    open('/');
    expect(await screen.findByRole('heading', { name: 'WoodYard Traders' })).toBeInTheDocument();
    expect(main().getByText('Rs 307,100')).toBeInTheDocument();
    expect(await main().findByRole('button', { name: /^Al-Madina Bricks.*LES-4521/ })).toBeInTheDocument();
  });

  it('saves a stock in that starts like the last one, so only the weight is typed', async () => {
    const type = userEvent.setup();
    open('/stock-in');
    const before = readFake('businesses/demo/warehouses/lhr')!.stockKg as number;
    expect((await screen.findAllByRole('button', { name: 'Type a weight to save' }))[0]).toBeDisabled();
    expect(screen.getByText('Same as last time')).toBeInTheDocument();
    await type.click(screen.getByRole('button', { name: /^To warehouse/ }));
    await type.click(screen.getByRole('menuitemradio', { name: 'Lahore' }));
    await type.type(screen.getByLabelText('Ali Workshop, Kg'), '400');
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('1 workshop')).toBeInTheDocument();
    expect(readFake('businesses/demo/warehouses/lhr')!.stockKg).toBe(before + 400);
  });

  it('sends a truck without its number, with an advance from the buyer', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    const before = { cash: readFake('businesses/demo')!.cash as number, balance: readFake('businesses/demo/people/madina')!.balance as number };
    const box = await screen.findByLabelText('My stock, Kg');
    // The number waits with what is not needed every day.
    expect(screen.getByLabelText('Truck number').closest('details')).not.toHaveAttribute('open');
    await type.type(box, '400');
    const pays = within(await screen.findByRole('radiogroup', { name: 'Buyer pays now' }));
    expect(pays.getByRole('radio', { name: 'Not paid' })).toBeChecked();
    await type.click(pays.getByRole('radio', { name: 'Advance' }));
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    expect(await screen.findAllByText('Type how much the buyer gave')).toHaveLength(2);
    await type.type(screen.getByLabelText('Advance received'), '2000');
    expect(screen.getByText('Still to take')).toHaveTextContent('Rs 3,200');
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    expect(await screen.findByText('Buyer paid')).toBeInTheDocument();
    expect(readFake('businesses/demo')!.cash).toBe(before.cash + 2000);
    expect(readFake('businesses/demo/people/madina')!.balance).toBe(before.balance + 3200);
    await type.click(screen.getByRole('button', { name: 'Open truck' }));
    expect(await screen.findByRole('heading', { level: 1, name: /^Al-Madina Bricks #\d+$/ })).toBeInTheDocument();
    expect((await screen.findByText('Left to take')).closest('li')).toHaveTextContent('Rs 3,200');
  });

  it('follows an order: sent, weighed at the factory, completed for a round amount, and opened again by the owner', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    const before = { cash: readFake('businesses/demo')!.cash as number, balance: readFake('businesses/demo/people/madina')!.balance as number };
    await type.type(await screen.findByLabelText('My stock, Kg'), '400');
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    await type.click(await screen.findByRole('button', { name: 'Open truck' }));
    await screen.findByRole('heading', { level: 1, name: /^Al-Madina Bricks #\d+$/ });
    const total = async () => (await screen.findByText(/^Total bill/)).closest('.shadow-card')!;
    expect(await total()).toHaveTextContent('Rs 5,200');
    expect(screen.queryByRole('button', { name: 'Complete order' })).toBeNull();

    await type.click(await screen.findByRole('button', { name: 'Reached factory' }));
    const factory = within(await screen.findByRole('dialog'));
    await type.type(factory.getByLabelText('Weight at factory, Munn'), '9');
    await type.type(factory.getByLabelText('Weight at factory, Kg'), '20');
    expect(factory.getByText('New bill').parentElement).toHaveTextContent('Rs 4,940');
    await type.click(factory.getByRole('radio', { name: 'Sent weight' }));
    expect(factory.getByText('New bill').parentElement).toHaveTextContent('Rs 5,200');
    await type.click(factory.getByRole('radio', { name: 'Factory weight' }));
    await type.click(factory.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await total()).toHaveTextContent('Rs 4,940'));
    expect(main().getAllByText('20 kg less').length).toBeGreaterThan(0);

    await type.click(await screen.findByRole('button', { name: 'Complete order' }));
    const complete = within(await screen.findByRole('dialog'));
    const net = complete.getByLabelText('Net amount you accept');
    await type.clear(net);
    await type.type(net, '5000');
    await type.click(complete.getByRole('button', { name: 'Complete order' }));
    expect(await complete.findByText('It cannot be more than the bill.')).toBeInTheDocument();
    await type.clear(net);
    await type.type(net, '4900');
    expect(complete.getByText('Rs 40 will be let go')).toBeInTheDocument();
    await type.click(complete.getByRole('button', { name: 'Complete order' }));
    expect((await main().findAllByText('Order completed')).length).toBeGreaterThan(0);
    expect([readFake('businesses/demo')!.cash, readFake('businesses/demo/people/madina')!.balance]).toEqual([before.cash + 4900, before.balance]);
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Take payment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change' })).toBeNull();

    await type.click(screen.getByRole('button', { name: 'Reopen order' }));
    await type.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Reopen' }));
    await type.click(await screen.findByRole('button', { name: 'More' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Edit', 'Truck returned', 'Cancel this entry']);
    expect(readFake('businesses/demo/people/madina')!.balance).toBe(before.balance + 40);
  });

  it('lists the trucks by who they went to, and only the open or the completed ones', async () => {
    const type = userEvent.setup();
    open('/trucks');
    const rows = () => main().queryAllByRole('link', { name: /munn/ });
    await waitFor(() => expect(rows().length).toBeGreaterThan(1));
    const all = rows().length;
    expect(rows()[0]!.textContent).not.toMatch(/Truck|LES/);
    await type.click(main().getByRole('button', { name: 'Completed' }));
    const done = rows().length;
    await type.click(main().getByRole('button', { name: 'Open' }));
    expect(rows().length + done).toBe(all);
    await type.click(main().getByRole('button', { name: 'Search' }));
    await type.type(screen.getByPlaceholderText('Buyer or truck number'), 'les-4521');
    await waitFor(() => expect(rows()).toHaveLength(1));
  });

  it('lists the expenses, and a wrong one is cancelled there', async () => {
    const type = userEvent.setup();
    open('/expenses');
    const cash = readFake('businesses/demo')!.cash as number;
    await type.click(await screen.findByRole('button', { name: /^Tea and food/ }));
    await type.click(await screen.findByRole('button', { name: 'Cancel this entry' }));
    const ask = within((await screen.findAllByRole('dialog')).at(-1)!);
    await type.click(ask.getAllByRole('button', { name: /^Cancel/ }).at(-1)!);
    await waitFor(() => expect(readFake('businesses/demo')!.cash).toBe(cash + 1200));
    expect(main().queryByRole('button', { name: /^Tea and food/ })).toBeNull();
  });

  it('takes money in: a likely person, "All" for what they owe, and the balance beside the button', async () => {
    const type = userEvent.setup();
    open('/money-in');
    const before = readFake('businesses/demo/people/madina')!.balance as number;
    await type.click(await screen.findByRole('button', { name: /Al-Madina Bricks/ }));
    await type.click(screen.getByRole('button', { name: /^All Rs/ }));
    expect(screen.getAllByText('After this').length).toBeGreaterThan(0);
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('The balance is updated.')).toBeInTheDocument();
    expect(readFake('businesses/demo/people/madina')!.balance).toBe(0);
    expect(before).toBeGreaterThan(0);
  });

  it('gives an advance from the Advance tab', async () => {
    const type = userEvent.setup();
    open('/money-out');
    await type.click(await screen.findByRole('radio', { name: 'Advance' }));
    await type.click(screen.getAllByRole('button', { name: /Sheikh Wood Works|Hamid Furniture/ })[0]!);
    await type.type(screen.getByLabelText('Amount'), '5000');
    expect(screen.getByLabelText('Amount')).toHaveValue('5,000');
    expect(screen.getAllByText('Advance after this').length).toBeGreaterThan(0);
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('The balance is updated.')).toBeInTheDocument();
  });

  it('lets staff without rates record a stock in by weight alone', async () => {
    seedFake('businesses/demo/staff/owner', { name: 'Imran', role: 'Assistant', permissions: ['AddStockIn'] });
    const type = userEvent.setup();
    open('/stock-in');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    expect(screen.queryByText(/per munn|Add rate/)).not.toBeInTheDocument();
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('1 workshop')).toBeInTheDocument();
    expect(readFake('businesses/demo/workshops/ali')!.rate).toBe('Rs 350 per munn');
  });

  it('keeps a rate changed on stock in as the usual rate, with its history', async () => {
    const type = userEvent.setup();
    open('/stock-in');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    await type.click(screen.getByRole('button', { name: 'Rs 350 per munn' }));
    const rate = await screen.findByLabelText('Rate per munn');
    await type.clear(rate);
    await type.type(rate, '360');
    await type.click(screen.getByRole('button', { name: 'Done' }));
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('1 workshop')).toBeInTheDocument();
    expect(readFake('businesses/demo/workshops/ali')!.rate).toBe('Rs 360 per munn');
    const history = pathsFake('businesses/demo/workshops/ali/rates/').map((path) => readFake(path));
    expect(history).toContainEqual(expect.objectContaining({ from: 350, to: 360, by: 'Rehan' }));
  });

  it("asks a buyer's usual rate on the form itself, and keeps the history", async () => {
    const type = userEvent.setup();
    open('/people/madina/edit');
    const rate = await screen.findByLabelText('Usual rate per munn');
    const before = Number(String(readFake('businesses/demo/people/madina')!.rate).replace(/\D/g, ''));
    expect(rate.closest('dialog')).toBeNull();
    await type.clear(rate);
    await type.type(rate, '565');
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    await waitFor(() => expect(readFake('businesses/demo/people/madina')!.rate).toBe('Rs 565 per munn'));
    const history = pathsFake('businesses/demo/people/madina/rates/').map((path) => readFake(path));
    expect(history).toContainEqual(expect.objectContaining({ from: before, to: 565, by: 'Rehan' }));
  });

  it('loads my own stock and a workshop on one truck, for one buyer', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    await screen.findByLabelText('My stock, Kg');
    const had = stock();
    // Taken off, it waits behind the plus.
    await type.click(screen.getByRole('button', { name: 'Remove My stock' }));
    await type.click(screen.getByRole('button', { name: 'Add workshop or cash purchase' }));
    await type.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /^My stock/ }));
    await type.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add 1' }));
    await type.type(await screen.findByLabelText('My stock, Kg'), '400');
    await type.type(screen.getByLabelText('Ali Workshop, Kg'), '205');
    await type.click(screen.getByRole('button', { name: /Profit|Loss/ }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByText(/^605 kg/)).toHaveTextContent('605 kg = 15 munn 5 kg');
    expect(sheet.getByText('5 munn 5 kg × Rs 350')).toBeInTheDocument();
    await type.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    expect(await screen.findByRole('button', { name: 'Open truck' })).toBeInTheDocument();
    expect(stock()).toBe(had - 400);
  });

  it('takes a truck back: all of it is my stock, and the list says so', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    await screen.findByLabelText('My stock, Kg');
    const before = { stock: stock(), balance: readFake('businesses/demo/people/madina')!.balance as number };
    await type.type(screen.getByLabelText('My stock, Kg'), '400');
    await type.type(screen.getByLabelText('Truck rent'), '500');
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    await type.click(await screen.findByRole('button', { name: 'Open truck' }));
    await type.click(await screen.findByRole('button', { name: 'More' }));
    await type.click(screen.getByRole('menuitem', { name: 'Truck returned' }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByLabelText('Weight that came back, Munn')).toHaveValue('10');
    expect(sheet.getByText(/all of it/)).toBeInTheDocument();
    await type.type(sheet.getByLabelText('Return rent'), '300');
    expect(sheet.getByText('Loss').parentElement).toHaveTextContent('Rs 800');
    await type.click(sheet.getByRole('button', { name: 'Save' }));
    expect(await main().findByText(/went into My stock/)).toHaveTextContent('10 munn');
    expect(main().getByText('Came back').parentElement).toHaveTextContent('10 munn');
    expect(screen.queryByRole('link', { name: 'Take payment' })).toBeNull();
    expect([stock(), readFake('businesses/demo/people/madina')!.balance]).toEqual([before.stock, before.balance]);
    cleanup();
    open('/trucks');
    await screen.findByRole('main');
    expect(await main().findByRole('link', { name: /10 munn came back.*Returned/ })).toBeInTheDocument();
  });

  it('puts all of a truck in my stock when the buyer cancels', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    await screen.findByLabelText('My stock, Kg');
    const had = stock();
    await type.type(screen.getByLabelText('My stock, Kg'), '400');
    await type.click(screen.getAllByRole('button', { name: 'Send truck' })[0]!);
    await type.click(await screen.findByRole('button', { name: 'Open truck' }));
    expect(stock()).toBe(had - 400);
    await type.click(await screen.findByRole('button', { name: 'More' }));
    await type.click(screen.getByRole('menuitem', { name: 'Cancel this entry' }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(await sheet.findByRole('button', { name: 'Buyer cancelled' })).toHaveAttribute('aria-pressed', 'true');
    // Another reason is a wrong entry: a note, and no way back to pay for.
    await type.click(sheet.getByRole('button', { name: 'Entered twice' }));
    expect(sheet.queryByLabelText('Return rent')).toBeNull();
    expect(sheet.getByLabelText('Note (optional)')).toBeInTheDocument();
    await type.click(sheet.getByRole('button', { name: 'Buyer cancelled' }));
    expect(sheet.getByLabelText('Return rent')).toBeInTheDocument();
    await type.click(sheet.getByRole('button', { name: 'Cancel entry' }));
    expect(await main().findByText('Buyer cancelled')).toBeInTheDocument();
    expect(stock()).toBe(had);
    cleanup();
    open('/trucks');
    await screen.findByRole('main');
    await type.click(await main().findByRole('button', { name: 'Cancelled' }));
    expect(await main().findByRole('link', { name: /10 munn came back.*Buyer cancelled/ })).toBeInTheDocument();
  });

  it('has the actions of a stock in behind the three dots', async () => {
    const type = userEvent.setup();
    const path = pathsFake('businesses/demo/entries/').find((found) => { const e = readFake(found)!; return e.kind === 'StockIn' && !e.refId && e.status !== 'Cancelled'; })!;
    open(`/stock-ins/${path.split('/').at(-1)}`);
    await type.click(await screen.findByRole('button', { name: 'More' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Edit', 'Share', 'Cancel this entry']);
    await type.click(screen.getByRole('menuitem', { name: 'Share' }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByRole('button', { name: 'Picture' })).toHaveAttribute('aria-pressed', 'true');
    expect(sheet.getByRole('button', { name: 'Share' })).toBeInTheDocument();
  });

  it('shares the lists of stock and trucks, with the profit only when it is ticked', async () => {
    const type = userEvent.setup();
    for (const [path, name, choices] of [['/stock-ins', 'Share stock', ['Rates and bills', 'Labourers and wages', 'Other expenses']], ['/trucks', 'Share trucks', ['Collected from', 'Bills and payments', 'Cost and profit']]] as const) {
      open(path);
      await type.click(await screen.findByRole('button', { name }));
      const sheet = within(await screen.findByRole('dialog'));
      expect(sheet.getByRole('button', { name: 'PDF' })).toHaveAttribute('aria-pressed', 'true');
      expect(choices.map((choice) => (sheet.getByRole('checkbox', { name: new RegExp(choice) }) as HTMLInputElement).checked)).toEqual(choices.map((choice) => choice !== 'Cost and profit'));
      cleanup();
    }
    // Nothing on these days: nothing to share.
    open('/trucks?from=2020-01-01&to=2020-01-02');
    expect(await screen.findByText('No trucks on these days')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share trucks' })).toBeNull();
  });

  it('keeps a cancelled truck in the list, crossed out and not counted', async () => {
    const type = userEvent.setup();
    const [path] = pathsFake('businesses/demo/trucks/');
    const count = pathsFake('businesses/demo/trucks/').length;
    seedFake(path!, { ...readFake(path!), cancelled: true });
    open('/trucks');
    await screen.findByRole('main');
    await type.click(await main().findByRole('button', { name: 'Cancelled' }));
    const rows = main().getAllByRole('link', { name: /munn/ });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveAttribute('data-cancelled', 'true');
    expect(rows[0]).toHaveTextContent('Cancelled');
    expect(main().getByText(/^\d+ trucks?$/)).toHaveTextContent(`${count - 1} truck`);
  });

  it('lists what each workshop cost on a truck filled at them', async () => {
    const type = userEvent.setup();
    open('/send-truck');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    await type.click(screen.getByRole('button', { name: /Profit|Loss|Total cost/ }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByText('Ali Workshop')).toBeInTheDocument();
    expect(sheet.getByText('10 munn × Rs 350')).toBeInTheDocument();
    expect(sheet.getByText('Total cost')).toBeInTheDocument();
  });

  it('asks for the buyer rate instead of showing a loss', async () => {
    for (const id of ['madina', 'ghazi']) seedFake(`businesses/demo/people/${id}`, { ...readFake(`businesses/demo/people/${id}`), rate: '' });
    for (const path of pathsFake('businesses/demo/trucks/')) seedFake(path, { ...readFake(path), drops: [] });
    const type = userEvent.setup();
    open('/send-truck');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    await type.click(screen.getByRole('button', { name: /Total cost/ }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByText('Add rate')).toBeInTheDocument();
    expect(sheet.queryByText(/Loss|Profit/)).not.toBeInTheDocument();
  });

  it('takes a workshop off and puts it back with its weight', async () => {
    const type = userEvent.setup();
    open('/stock-in');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    await type.click(screen.getByRole('button', { name: 'Remove Ali Workshop' }));
    expect(screen.queryByLabelText('Ali Workshop, Kg')).not.toBeInTheDocument();
    await type.click(screen.getAllByRole('button', { name: 'Undo' })[0]!);
    expect(screen.getByLabelText('Ali Workshop, Kg')).toHaveValue('400');
  });

  it('saves a cash purchase with no workshop or labourer, part of it paid later', async () => {
    const type = userEvent.setup();
    open('/stock-in');
    await type.click(await screen.findByRole('button', { name: 'Add workshop or cash purchase' }));
    // Several at once: tick them, then one button adds them all.
    const list = within(await screen.findByRole('dialog', { name: 'Choose workshops' }));
    expect(list.getByRole('button', { name: 'Choose workshops' })).toBeDisabled();
    const free = list.getAllByRole('button', { pressed: false }).filter((row) => !row.textContent.includes('cash'))[0]!;
    await type.click(list.getByRole('button', { name: /Bought with cash/ }));
    expect(list.getByRole('button', { name: 'Add cash purchase' })).toBeEnabled();
    await type.click(free);
    await type.click(list.getByRole('button', { name: 'Add 1 workshop + cash' }));
    const cash = readFake('businesses/demo')!.cash as number;
    await type.type(screen.getByLabelText('Bought with cash, Kg'), '400');
    // No usual rate: the button asks for it and opens the row's sheet.
    await type.click(screen.getAllByRole('button', { name: 'Add rate' }).at(-1)!);
    await type.type(await screen.findByLabelText('Rate per munn'), '400');
    await type.click(screen.getByRole('radio', { name: 'Part cash' }));
    const done = () => type.click(screen.getByRole('button', { name: 'Done' }));
    await done();
    expect(await screen.findByText("Type the seller's name")).toBeInTheDocument();
    expect(screen.getByText('Type how much you paid now')).toBeInTheDocument();
    await type.type(screen.getByLabelText('Seller name'), 'Akram');
    await type.type(screen.getByLabelText('Paid now'), '1000');
    await done();
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('1 cash purchase')).toBeInTheDocument();
    expect(readFake('businesses/demo')!.cash).toBe(cash - 1000);
  });

  it('hides money and buttons a staff member has no permission for', async () => {
    seedFake('businesses/demo/staff/owner', { name: 'Imran', role: 'Assistant', permissions: ['AddStockIn'], cities: ['kasur'] });
    open('/');
    expect(await screen.findByText(/Some things are hidden for your role/)).toBeInTheDocument();
    expect(screen.queryByText('Rs 307,100')).not.toBeInTheDocument();
    expect(main().getByRole('link', { name: 'Stock in' })).toBeInTheDocument();
    expect(main().queryByRole('link', { name: 'Send truck' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Balances' })).not.toBeInTheDocument();
    expect(main().queryByText('Rs 156,000')).not.toBeInTheDocument();
  });

  it('shows a staff member only the warehouses the owner ticked, but lets him move stock to another one', async () => {
    seedFake('businesses/demo/staff/owner', { name: 'Imran', role: 'Assistant', permissions: ['AddStockIn', 'MoveStock'], warehouseIds: ['lhr'] });
    const page = open('/');
    expect(await screen.findByText('Sawdust in Lahore')).toBeInTheDocument();
    expect(main().queryByText('Faisalabad')).not.toBeInTheDocument();
    page.unmount();
    open('/move-stock');
    expect(within(await screen.findByLabelText('From warehouse')).getAllByRole('option')).toHaveLength(1);
    expect(within(screen.getByLabelText(/^To warehouse/)).queryByRole('option', { name: /Lahore/ })).not.toBeInTheDocument();
    expect(within(screen.getByLabelText(/^To warehouse/)).getByRole('option', { name: /Faisalabad/ })).toBeInTheDocument();
  });

  it('keeps a staff member out of pages he may not use, also by address, and hides what stock cost', async () => {
    seedFake('businesses/demo/staff/owner', { name: 'Imran', role: 'Assistant', permissions: ['AddStockIn', 'SeeProfit'] });
    for (const path of ['/warehouses/new', '/warehouses/lhr/edit', '/people/new', '/workshops/ali/edit', '/move-stock', '/correct-stock', '/send-truck', '/money-in', '/money-out', '/wages/bilal', '/expense', '/balances', '/day-book/print']) {
      const page = open(path);
      expect(await screen.findByRole('heading', { name: 'Not available', level: 1 }), path).toBeInTheDocument();
      page.unmount();
    }
    open('/trucks');
    expect((await screen.findAllByRole('link', { name: /munn/ })).length).toBeGreaterThan(0);
    expect(main().queryByText(/^Rs \d/)).not.toBeInTheDocument();
  });

  it('turns to Urdu, right to left', async () => {
    open('/balances');
    await screen.findByRole('heading', { name: 'Balances' });
    await act(() => setLanguage(true));
    expect(await screen.findByRole('heading', { name: 'حساب' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
    await act(() => setLanguage(false));
  });

  it('shows the stock of any days, with what it cost', async () => {
    const type = userEvent.setup();
    open('/stock-ins');
    const dates = await screen.findByRole('button', { name: /^Dates: / });
    expect(main().getByText('Total cost')).toBeInTheDocument();
    await type.click(dates);
    const sheet = within(await screen.findByRole('dialog', { name: 'Choose dates' }));
    await type.click(sheet.getByRole('button', { name: 'All' }));
    await type.click(sheet.getByRole('button', { name: /^Show \d+ stocks?$/ }));
    expect(await screen.findByRole('button', { name: 'Dates: All dates' })).toBeInTheDocument();
    // One tap is one day.
    await type.click(screen.getByRole('button', { name: /^Dates: / }));
    const again = within(await screen.findByRole('dialog', { name: 'Choose dates' }));
    await type.click(again.getByRole('button', { name: format(new Date(), 'PPPP') }));
    await type.click(again.getByRole('button', { name: /^Show/ }));
    expect(await screen.findByRole('button', { name: 'Dates: Today' })).toBeInTheDocument();
    // The month is on top, so a row says only its day.
    const day = () => main().getAllByRole('link').map((row) => row.querySelector('time')?.textContent).find(Boolean);
    expect(day()).toBe(format(new Date(), 'd'));
    // The search looks in all days, so there the month is said too.
    await type.click(main().getByRole('button', { name: 'Search' }));
    await type.type(screen.getByRole('searchbox'), 'ali');
    await waitFor(() => expect(day()).toBe(format(new Date(), 'dMMM')));
    await type.clear(screen.getByRole('searchbox'));
    await type.type(screen.getByRole('searchbox'), 'nobody at all');
    expect(await screen.findByText('Nothing found')).toBeInTheDocument();
    await type.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.getByRole('heading', { name: 'Stock' })).toBeInTheDocument();
  });

  it('crosses out the whole of a cancelled entry', async () => {
    const type = userEvent.setup();
    open('/day-book');
    await type.click(await screen.findByRole('button', { name: /Tea and food/ }));
    await type.click(await screen.findByRole('button', { name: 'Cancel this entry' }));
    await type.click(await screen.findByRole('button', { name: 'Cancel entry' }));
    await waitFor(() => expect(main().getByText('Tea and food').closest('[data-cancelled]')).toHaveTextContent(/Tea and food.*cash.*Rs 1,200/));
  });

  it('sets up a new business: details, warehouses, workshops, then Home', async () => {
    const type = userEvent.setup();
    resetFake();
    seedFake('users/owner', { name: 'Rehan', login: '0300 1234567', businesses: {} });
    open('/');
    await type.type(await screen.findByLabelText(/Business name/), 'Test Yard');
    // Typed once already, when the account was made.
    expect(screen.queryByLabelText('Phone')).not.toBeInTheDocument();
    // A well-known city takes one press and brings its Urdu name along.
    await type.click(screen.getByLabelText(/City/));
    await type.type(await screen.findByLabelText('Find a city'), 'lah');
    await type.click(await screen.findByRole('button', { name: /Lahore/ }));
    await waitFor(() => expect(screen.getByLabelText(/City/)).toHaveTextContent('Lahore'));
    await type.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByRole('heading', { name: 'Where do you keep the sawdust?' })).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
    expect(Object.values((readFake('users/owner')!.businesses as Record<string, unknown>)).length).toBe(1);
    expect(readFake(pathsFake('businesses/').find((path) => path.split('/').length === 2)!)?.phone).toBe('0300 1234567');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    await type.type(await screen.findByLabelText(/Warehouse name/), 'Main warehouse');
    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument();
    // A labourer added from here is chosen at once, and the typed warehouse stays.
    await type.click(screen.getByLabelText('In charge'));
    await type.click(await screen.findByRole('button', { name: 'New labourer' }));
    const popup = within(await screen.findByRole('dialog'));
    await type.type(popup.getByLabelText(/^Name/), 'Karim');
    await type.click(popup.getByRole('button', { name: 'Add labourer' }));
    await waitFor(() => expect(screen.getByLabelText('In charge')).toHaveTextContent('Karim'));
    await type.type(screen.getByLabelText('Stock now'), '200');
    await type.click(screen.getByRole('button', { name: 'Next' }));

    // Back shows what is there already, and the typed step is not lost.
    await screen.findByLabelText(/Workshop name \(English\)/);
    await type.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('link', { name: 'Edit Main warehouse' })).toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 550)));
    await type.click(screen.getByRole('button', { name: 'Next' }));
    await type.type(await screen.findByLabelText(/Workshop name \(English\)/), 'Ali Workshop');
    await type.type(screen.getByLabelText('Rate per munn'), '350');
    await type.type(screen.getByLabelText('Advance given now'), '50000');
    await type.click(screen.getByRole('button', { name: 'Add workshop' }));
    // The advance is an entry already, but the owner can still add more workshops.
    expect(await screen.findByText('Lahore · Rs 350 per munn · Rs 50,000')).toBeInTheDocument();
    await type.click(screen.getByRole('button', { name: 'Finish' }));

    expect(await screen.findByText('You are ready.')).toBeInTheDocument();
    expect(main().getByText('= 8,000 kg')).toBeInTheDocument();
  });

  it('opens Home after every step is skipped', async () => {
    const type = userEvent.setup();
    seedFake('businesses/demo', { ...readFake('businesses/demo'), onboardingSkipped: false });
    open('/setup/warehouses');
    // A second press right after the first counts as a double click.
    for (const name of ['Next', 'Finish']) { await type.click(await screen.findByRole('button', { name })); await act(() => new Promise((resolve) => setTimeout(resolve, 550))); }
    expect(await screen.findByText('You are ready.')).toBeInTheDocument();
    expect(readFake('businesses/demo')?.onboardingSkipped).toBe(true);
  });

  it('sorts the workshops from a menu, and says "Settled" instead of Rs 0', async () => {
    const type = userEvent.setup();
    open('/workshops');
    const names = () => main().getAllByRole('link').filter((link) => /^\/workshops\/(?!new)/.test(link.getAttribute('href')!)).map((link) => link.textContent!);
    await screen.findByRole('link', { name: /Ali Workshop/ });
    expect(names().some((name) => /Rs 0/.test(name))).toBe(false);
    const byName = names();
    await type.click(main().getByRole('button', { name: 'Sort by' }));
    expect(screen.getByRole('menuitemradio', { name: 'Name' })).toBeChecked();
    await type.click(screen.getByRole('menuitemradio', { name: 'You owe most' }));
    expect(names()).not.toEqual(byName);
    expect(names()[0]).toMatch(/You owe/);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('saves the address of a warehouse, and asks for no map pin', async () => {
    const type = userEvent.setup();
    open('/warehouses/lhr/edit');
    const address = await screen.findByLabelText('Address');
    expect(screen.queryByRole('button', { name: /map/i })).toBeNull();
    await type.clear(address);
    await type.type(address, 'Ravi Road, near the bridge');
    await type.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(readFake('businesses/demo/warehouses/lhr')?.address).toBe('Ravi Road, near the bridge'));
  });

  it('has Workshops first in More, then the day book and the expenses', async () => {
    open('/more');
    const rows = (await screen.findByRole('link', { name: /^Workshops/ })).parentElement!;
    expect(within(rows).getAllByRole('link').map((link) => link.textContent)).toEqual(['Workshops', 'People', 'Warehouses', 'Day book', 'Expenses', 'Settings']);
  });

  it.each(['/warehouses', '/workshops/ali', '/people/madina', '/trucks', '/expenses', '/day-book', '/day-book/print', '/slips', '/reminders', '/search?q=ali', '/send-truck', '/money-in', '/money-out', '/waiting', '/people/madina/statement', '/workshops/ali/statement',
    '/wages/bilal', '/expense', '/move-stock', '/correct-stock', '/people/new', '/workshops/ali/edit', '/warehouses/lhr/edit', '/settings', '/settings/staff', '/settings/staff/new', '/settings/staff/imran',
    '/settings/account', '/settings/business', '/settings/appearance', '/settings/people-types', '/settings/units', '/settings/cities', '/settings/rates', '/settings/expense-types', '/settings/backup', '/settings/history'])('opens %s', async (path) => {
    open(path);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('two businesses of one owner', () => {
  beforeEach(async () => {
    window.history.replaceState({}, '', '/?partners');
    resetFake();
    await seedDemo();
    window.history.replaceState({}, '', '/');
  });
  const start = async (path: string) => { open(path); await userEvent.click(await screen.findByRole('button', { name: /WoodYard Traders/ })); };

  it('sells stock to the other business: oldest first, the partner gets his part, and it is in stock there', async () => {
    const type = userEvent.setup();
    await start('/sell-stock');
    await type.click(await screen.findByRole('button', { name: /^From/ }));
    await type.click(screen.getByRole('menuitemradio', { name: 'Gujranwala' }));
    await type.type(screen.getByLabelText('Weight, Kg'), '18400');
    await type.click(screen.getAllByRole('button', { name: 'Add rate' })[0]!);
    await type.type(await screen.findByLabelText('Rate per munn'), '550');
    await type.click(screen.getByRole('button', { name: 'Done' }));
    // 400 munn were there before; the 60 bought from Usman's workshop came last: 33,000 less 25,200, and 40% of that.
    await type.click(screen.getByRole('button', { name: /253,000/ }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('With Usman, 60 munnTrading paysRs 33,000Workshop and labour− Rs 25,200Usman gets 40%Rs 3,120');
    await type.keyboard('{Escape}');
    const balance = readFake('businesses/demo/people/usman')!.balance as number;
    const cash = readFake('businesses/demo')!.cash as number;
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    expect(await screen.findByText('It is sold here, and it is in stock there.')).toBeInTheDocument();
    expect(readFake('businesses/demo/warehouses/guj')!.stockKg).toBe(0);
    expect(readFake('businesses/demo')!.cash).toBe(cash + 253_000);
    expect(readFake('businesses/demo/people/usman')!.balance).toBe(balance + 3_120);
    expect(readFake('businesses/trading/warehouses/shop')).toMatchObject({ stockKg: 18_400, avgCostPerMunn: 550 });
    expect(readFake('businesses/trading')!.cash).toBe(200_000 - 253_000);
  });

  it('opens the other business from its name on Home', async () => {
    const type = userEvent.setup();
    await start('/');
    await type.click(await screen.findByRole('button', { name: /WoodYard Traders/ }));
    expect(await screen.findByRole('menuitem', { name: 'Add business' })).toBeInTheDocument();
    await type.click(screen.getByRole('menuitemradio', { name: 'Trading' }));
    expect(await screen.findByText('Rs 200,000')).toBeInTheDocument();
  });

  it('asks no selling price on a stock in', async () => {
    await start('/stock-in');
    expect((await screen.findAllByText(/40%/)).length).toBe(2);
    expect(screen.queryByText('Price to my business')).toBeNull();
  });
});

describe('mine and partnership', () => {
  beforeEach(async () => {
    window.history.replaceState({}, '', '/?partners');
    resetFake();
    await seedDemo();
    window.history.replaceState({}, '', '/');
  });
  const start = async (path: string) => { open(path); await userEvent.click(await screen.findByRole('button', { name: /WoodYard Traders/ })); };
  const entries = () => pathsFake('businesses/demo/entries/').map((path) => ({ id: path.split('/').at(-1)!, ...readFake(path) }) as Record<string, unknown> & { id: string });
  const live = (warehouseId: string) => entries().filter((e) => e.kind === 'StockIn' && e.warehouseId === warehouseId && e.status !== 'Cancelled').at(-1)!;

  it('chooses for one purchase whose its profit is, also when it is bought with cash', async () => {
    const type = userEvent.setup();
    await start('/stock-in');
    await type.type(await screen.findByLabelText('Ali Workshop, Kg'), '400');
    const rate = (of: string) => screen.getByLabelText(`${of}, Kg`).parentElement!.querySelector<HTMLElement>('[data-rate]')!;
    expect(rate('Ali Workshop')).toHaveTextContent(/· 40%$/);
    await type.click(rate('Ali Workshop'));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByRole('radio', { name: '40% with Usman' })).toBeChecked();
    await type.click(sheet.getByRole('radio', { name: 'Only mine' }));
    await type.click(sheet.getByRole('button', { name: 'Done' }));
    expect(rate('Ali Workshop')).toHaveTextContent(/· Mine$/);
    await type.click(screen.getByRole('button', { name: 'Add workshop or cash purchase' }));
    await type.click(await screen.findByRole('button', { name: /Bought with cash/ }));
    await type.click(screen.getByRole('button', { name: /^Add cash/ }));
    await type.type(await screen.findByLabelText('Bought with cash, Kg'), '800');
    await type.click(screen.getAllByRole('button', { name: /^Add rate/ })[0]!);
    const cash = within(await screen.findByRole('dialog'));
    expect(cash.getByRole('radio', { name: 'Only mine' })).toBeChecked();
    await type.type(cash.getByLabelText('Rate per munn'), '300');
    await type.click(cash.getByRole('radio', { name: '40% with Usman' }));
    await type.click(cash.getByRole('button', { name: 'Done' }));
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    await screen.findByText(/1 cash purchase/);
    const pickups = entries().at(-1)!.pickups as Record<string, unknown>[];
    expect(pickups[0]).not.toHaveProperty('partnerId');
    expect(pickups[1]).toMatchObject({ seller: '', paidCash: true, partnerId: 'usman', partnerShare: 40 });
  });

  it('changes a saved stock in on its own page, and opens the new one', async () => {
    const type = userEvent.setup();
    const old = live('guj');
    const stock = readFake('businesses/demo/warehouses/guj')!.stockKg as number;
    await start(`/stock-ins/${old.id}`);
    await type.click(await screen.findByRole('button', { name: 'More' }));
    await type.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(await screen.findByRole('heading', { name: 'Edit stock in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Ali Workshop, Kg')).toHaveValue('2,400');
    await type.click(screen.getByRole('button', { name: 'Bashir' }));
    await type.clear(screen.getByLabelText('Ali Workshop, Kg'));
    await type.type(screen.getByLabelText('Ali Workshop, Kg'), '2000');
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    // 50 munn at Rs 400, the rickshaw as before, and Bashir's wage.
    expect((await main().findAllByText('Rs 22,200')).length).toBeGreaterThan(0);
    expect(await main().findByText(/40% with Usman/)).toBeInTheDocument();
    expect(readFake(`businesses/demo/entries/${old.id}`)).toMatchObject({ status: 'Cancelled', cancelReason: 'Stock in changed' });
    expect(readFake('businesses/demo/warehouses/guj')!.stockKg).toBe(stock - 400);
  });

  it('shows on Stock and on Home how much is mine and how much is shared', async () => {
    const type = userEvent.setup();
    await start('/stock-ins');
    const tabs = within(await main().findByRole('radiogroup', { name: 'Whose' }));
    const rows = () => main().getAllByRole('link').filter((a) => /munn/.test(a.textContent ?? ''));
    await type.click(tabs.getByRole('radio', { name: 'Partnership' }));
    // Two went straight on a truck, one of them only in part from his workshop: just that part counts.
    expect(rows().map((row) => within(row).getAllByText(/^[\d,]+ munn$/)[0]!.textContent).sort()).toEqual(['60 munn', '60 munn', '80 munn']);
    expect(rows().filter((row) => /part of 100 munn/.test(row.textContent!))).toHaveLength(1);
    expect(main().getByText('Partnership', { selector: 'li span' }).closest('li')).toHaveTextContent('200 munn');
    await type.click(tabs.getByRole('radio', { name: 'Only mine' }));
    expect(rows().filter((row) => /part of/.test(row.textContent!))).toHaveLength(1);
    cleanup();
    await start('/');
    expect((await main().findByText('Partnership')).closest('p')).toHaveTextContent('Partnership60 munnRs 25,200');
  });
});

describe('names in English and Urdu', () => {
  it('adds a workshop with an Urdu name in a city typed by hand', async () => {
    const type = userEvent.setup();
    open('/workshops/new');
    await type.click((await screen.findAllByRole('button', { name: 'Save' }))[0]!);
    // Under its box, and over the button.
    expect(await screen.findAllByText('Type a name')).toHaveLength(2);
    await type.type(screen.getByLabelText('Name (Urdu)'), 'بسم اللہ آرا');
    expect(screen.queryByText('Type a name')).not.toBeInTheDocument();
    await type.click(screen.getByLabelText(/^City/));
    // The other cities of the business are found by either name.
    await type.type(await screen.findByLabelText('Find a city'), 'فیصل');
    expect(await screen.findByRole('button', { name: /Faisalabad/ })).toBeInTheDocument();
    // Half a name finds it; adding just what was typed stays a small line.
    await type.clear(screen.getByLabelText('Find a city'));
    await type.type(screen.getByLabelText('Find a city'), 'tandl');
    expect(await screen.findByRole('button', { name: /Tandlianwala/ })).toBeInTheDocument();
    expect(screen.getByText('Not your city?')).toBeInTheDocument();
    await type.clear(screen.getByLabelText('Find a city'));
    await type.type(screen.getByLabelText('Find a city'), 'Kot Radha');
    expect(await screen.findByText('Not in the list yet.')).toBeInTheDocument();
    // One press, without a second form.
    await type.click(await screen.findByRole('button', { name: 'Add \u201cKot Radha\u201d' }));
    await waitFor(() => expect(screen.getByLabelText(/^City/)).toHaveTextContent('Kot Radha'));
    await type.click(screen.getAllByRole('button', { name: 'Save' })[0]!);
    await waitFor(() => expect(pathsFake('businesses/demo/workshops/').map(readFake).find((d) => d?.urdu === 'بسم اللہ آرا')).toMatchObject({ name: '' }));
  });

  it('shows the names of the chosen language, also in old entries', async () => {
    await act(() => setLanguage(true));
    open('/day-book');
    expect(await screen.findByRole('button', { name: /رانا فرنیچر|علی ورکشاپ|Ghazi Bricks/ })).toBeInTheDocument();
    expect(await screen.findAllByText(/لاہور/)).not.toHaveLength(0);
    await act(() => setLanguage(false));
    expect(await screen.findAllByText(/Lahore · /)).not.toHaveLength(0);
  });

  it('opens old records that still hold the name of a city', async () => {
    seedFake('businesses/demo/workshops/old', { name: 'Old Saw Mill', nameLower: 'old saw mill', city: 'Lahore', balance: 0 });
    open('/workshops/old');
    expect(await screen.findAllByText(/Lahore/)).not.toHaveLength(0);
    expect(readFake('businesses/demo/workshops/old')).toMatchObject({ cityId: 'lahore' });
  });
});
