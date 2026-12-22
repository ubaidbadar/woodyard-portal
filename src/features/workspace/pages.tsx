import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import ErrorBoundary from '../../ui/error_boundary';
import Loading from '../shared/loading';
import PageError from '../shared/page_error';
import Shell from './shell';

const loads: (() => Promise<unknown>)[] = [];
/** A page in its own file, so the first one opens fast. The others are fetched when the browser has nothing else to do. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the same bound as React.lazy.
function page<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  loads.push(load);
  return lazy(load);
}

const Home = page(() => import('../home/home'));
const Warehouses = page(() => import('../stock/warehouses'));
const WarehouseForm = page(() => import('../stock/warehouse_form'));
const MoveStock = page(() => import('../stock/move_stock'));
const CorrectStock = page(() => import('../stock/correct_stock'));
const StockIn = page(() => import('../stock/stock_in'));
const SendTruck = page(() => import('../stock/send_truck'));
const TruckPage = page(() => import('../stock/truck_page'));
const Directory = page(() => import('../people/directory'));
const PersonForm = page(() => import('../people/person_form'));
const Payment = page(() => import('../money/payment'));
const Wages = page(() => import('../money/wages'));
const Expense = page(() => import('../money/expense'));
const Balances = page(() => import('../money/balances'));
const DayBook = page(() => import('../records/day_book'));
const Slips = page(() => import('../records/slips'));
const Reminders = page(() => import('../records/reminders'));
const SearchPage = page(() => import('../records/search'));
const Reports = page(() => import('../reports/reports'));
const StockReport = page(() => import('../reports/stock_report'));
const BusinessReport = page(() => import('../reports/business_report'));
const Settings = page(() => import('../settings/settings'));
const SettingsPages = page(() => import('../settings/settings_pages'));

/** A form starts fresh for each record it edits. */
function Edit({ of: Form }: { of: typeof PersonForm }) {
  const { id } = useParams();
  return <Form key={id ?? 'new'} />;
}

export default function Pages() {
  const { pathname } = useLocation();
  useEffect(() => {
    const timer = window.setTimeout(() => loads.forEach((load) => void load().catch(() => { /* Fetched again when opened. */ })), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return <Shell>
    <ErrorBoundary key={pathname} fallback={({ error, reset }) => <PageError error={error} reset={reset} />}><Suspense fallback={<Loading shape="page" />}>
      <Routes>
        <Route index element={<Home />} />
        <Route path="warehouses/new" element={<WarehouseForm key="new" />} />
        <Route path="warehouses/:id/edit" element={<Edit of={WarehouseForm} />} />
        <Route path="warehouses/:id?" element={<Warehouses />} />
        <Route path="move-stock" element={<MoveStock />} />
        <Route path="correct-stock" element={<CorrectStock />} />
        <Route path="stock-in" element={<StockIn />} />
        <Route path="send-truck" element={<SendTruck />} />
        <Route path="trucks/:id" element={<TruckPage />} />
        {(['workshops', 'people'] as const).map((path) => <Route key={path} path={path}>
          <Route path="new" element={<PersonForm key="new" workshop={path === 'workshops'} />} />
          <Route path=":id/edit" element={<Edit of={PersonForm} />} />
          <Route path=":id?" element={<Directory key={path} workshops={path === 'workshops'} />} />
        </Route>)}
        <Route path="payment" element={<Payment />} />
        <Route path="wages/:id?" element={<Wages />} />
        <Route path="expense" element={<Expense />} />
        <Route path="balances" element={<Balances />} />
        <Route path="day-book" element={<DayBook />} />
        <Route path="slips" element={<Slips />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/stock" element={<StockReport />} />
        <Route path="reports/business" element={<BusinessReport />} />
        <Route path="settings" element={<Settings />} />
        <Route path="settings/:page/:id?" element={<SettingsPages />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense></ErrorBoundary>
  </Shell>;
}
