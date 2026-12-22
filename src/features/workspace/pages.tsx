import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router';
import Loading from '../shared/loading';
import Shell from './shell';

const Home = lazy(() => import('../home/home'));
const Warehouses = lazy(() => import('../stock/warehouses'));
const WarehouseForm = lazy(() => import('../stock/warehouse_form'));
const MoveStock = lazy(() => import('../stock/move_stock'));
const CorrectStock = lazy(() => import('../stock/correct_stock'));
const StockIn = lazy(() => import('../stock/stock_in'));
const SendTruck = lazy(() => import('../stock/send_truck'));
const TruckPage = lazy(() => import('../stock/truck_page'));
const Directory = lazy(() => import('../people/directory'));
const PersonForm = lazy(() => import('../people/person_form'));
const Payment = lazy(() => import('../money/payment'));
const Wages = lazy(() => import('../money/wages'));
const Expense = lazy(() => import('../money/expense'));
const Balances = lazy(() => import('../money/balances'));
const DayBook = lazy(() => import('../records/day_book'));
const Slips = lazy(() => import('../records/slips'));
const Reminders = lazy(() => import('../records/reminders'));
const SearchPage = lazy(() => import('../records/search'));
const Reports = lazy(() => import('../reports/reports'));
const StockReport = lazy(() => import('../reports/stock_report'));
const BusinessReport = lazy(() => import('../reports/business_report'));
const Settings = lazy(() => import('../settings/settings'));
const SettingsPages = lazy(() => import('../settings/settings_pages'));

/** A form starts fresh for each record it edits. */
function Edit({ of: Form }: { of: typeof PersonForm }) {
  const { id } = useParams();
  return <Form key={id ?? 'new'} />;
}

export default function Pages() {
  return <Shell>
    <Suspense fallback={<Loading />}>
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
    </Suspense>
  </Shell>;
}
