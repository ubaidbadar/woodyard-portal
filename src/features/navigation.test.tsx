import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import userEvent from '@testing-library/user-event';
import useBack from '../hooks/useBack';
import useLeave from '../hooks/useLeave';
import useMenuLink from '../hooks/useMenuLink';
import useSwapLink from '../hooks/useSwapLink';
import useTrail from '../hooks/useTrail';

function App() {
  useTrail();
  const navigate = useNavigate();
  const menu = useMenuLink();
  const leave = useLeave();
  const swap = useSwapLink();
  const back = useBack('/parent');
  return <>
    <p data-testid="at">{useLocation().pathname}</p>
    {['/', '/people', '/more'].map((to) => <Link key={to} to={to} onClick={menu(to)}>{`menu ${to}`}</Link>)}
    <Link to="/warehouses">open warehouses</Link><Link to="/people/one">open one</Link><Link to="/people/one/edit">edit one</Link>
    <Link to="/create" {...swap('/create')}>to create</Link><Link to="/login" {...swap('/login')}>to login</Link>
    <button type="button" onClick={back}>arrow</button>
    {/* What the phone's own Back does. */}
    <button type="button" onClick={() => void navigate(-1)}>phone back</button>
    <button type="button" onClick={() => leave('/people/one')}>saved</button>
    <Routes><Route path="*" element={null} /></Routes>
  </>;
}

const type = userEvent.setup();
const at = (path: string) => waitFor(() => expect(screen.getByTestId('at')).toHaveTextContent(new RegExp(`^${path}$`)));
const press = async (name: string) => { await type.click(screen.getByText(name)); };
const phoneBack = () => press('phone back');
beforeEach(() => { sessionStorage.clear(); });
afterEach(() => { vi.clearAllMocks(); });
const start = (path = '/') => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);

it('menu pages do not pile up: Back from any of them is Home', async () => {
  start();
  for (const name of ['menu /people', 'menu /more', 'menu /people', 'menu /more']) await press(name);
  await at('/more');
  await phoneBack();
  await at('/');
});

it('Home in the menu goes back to the Home already there, also from deep inside', async () => {
  start();
  await press('menu /more');
  await press('open warehouses');
  await press('menu /');
  await at('/');
  await press('menu /people');
  await press('open one');
  await press('menu /more');
  await at('/more');
  await phoneBack();
  await at('/');
});

it('the arrow goes to the page before, and to the parent when there is none', async () => {
  start('/people/one');
  await press('arrow');
  await at('/parent');
  await press('menu /people');
  await press('open one');
  await press('arrow');
  await at('/people');
});

it('a saved form is not on the way back', async () => {
  start();
  await press('menu /people');
  await press('open one');
  await press('edit one');
  await press('saved');
  await at('/people/one');
  await phoneBack();
  await at('/people');
});

it('Log in and Create account swap places', async () => {
  start('/login');
  await press('to create');
  await press('to login');
  await at('/login');
  await press('to create');
  await press('arrow');
  await at('/login');
});
