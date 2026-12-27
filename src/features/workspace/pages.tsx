import { Suspense, useEffect, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation, useParams, type Location } from 'react-router';
import ErrorBoundary from '../../ui/error_boundary';
import lazyPage from '../../utils/lazyPage';
import Loading from '../shared/loading';
import PageError from '../shared/page_error';
import Allowed from './allowed';
import SetupDone from './setup_done';
import Shell from './shell';
import { useWorkspace } from './workspace';

const loads: (() => Promise<void>)[] = [];
/** A page in its own file, so the first one opens fast. The others are fetched when the browser has nothing else to do. */
function page<Props extends object>(source: () => Promise<{ default: ComponentType<Props> }>) {
  const made = lazyPage(source);
  loads.push(made.load);
  return made;
}

const More = page(() => import('./more'));
const Home = page(() => import('../home/home'));
const Setup = page(() => import('../start/setup'));
const Warehouses = page(() => import('../stock/warehouses'));
const WarehousePage = page(() => import('../stock/warehouse_page'));
const WarehouseForm = page(() => import('../stock/warehouse_form'));
const MoveStock = page(() => import('../stock/move_stock'));
const CorrectStock = page(() => import('../stock/correct_stock'));
const StockIn = page(() => import('../stock/stock_in'));
const SellStock = page(() => import('../stock/sell_stock'));
const StockList = page(() => import('../stock/stock_list'));
const StockInPage = page(() => import('../stock/stock_in_page'));
const SendTruck = page(() => import('../stock/send_truck'));
const TruckPage = page(() => import('../stock/truck_page'));
const Workshops = page(() => import('../people/workshops'));
const People = page(() => import('../people/people'));
const PersonPage = page(() => import('../people/person_detail'));
const PersonForm = page(() => import('../people/person_form'));
const Statement = page(() => import('../people/statement'));
const Money = page(() => import('../money/money'));
const Wages = page(() => import('../money/wages'));
const Expense = page(() => import('../money/expense'));
const Balances = page(() => import('../money/balances'));
const DayBook = page(() => import('../records/day_book'));
const Slips = page(() => import('../records/slips'));
const Waiting = page(() => import('../records/waiting'));
const Reminders = page(() => import('../records/reminders'));
const SearchPage = page(() => import('../records/search'));
const Reports = page(() => import('../reports/reports'));
const StockReport = page(() => import('../reports/stock_report'));
const BusinessReport = page(() => import('../reports/business_report'));
const Settings = page(() => import('../settings/settings'));
const SettingsPages = page(() => import('../settings/settings_pages'));

// Most visits start here.
void Home.load();
void Setup.load();

/** A form starts fresh for each record it edits. */
function Edit({ of: Form }: { of: ComponentType }) {
  const { id = '' } = useParams();
  const { pathname } = useLocation();
  const { byId, everyWarehouse } = useWorkspace();
  // Gone in the meantime: the list says so, instead of an empty form that would add someone new.
  if (!byId.has(id) && !everyWarehouse.some((w) => w.id === id)) return <Navigate to={pathname.replace(/\/edit$/, '')} replace />;
  return <Form key={id} />;
}

export default function Pages() {
  useEffect(() => {
    const timer = window.setTimeout(() => loads.forEach((load) => void load()), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return <Shell page={(at) => <PageAt at={at} />} />;
}

/** The page of an address. A wide window shows two at once. */
function PageAt({ at }: { at: Location }) {
  const { settingUp } = useWorkspace();
  return <ErrorBoundary resetKey={at.pathname} fallback={({ error, reset }) => <PageError error={error} reset={reset} />}><Suspense fallback={<Loading shape="page" />}>
      <Routes location={at}>
        <Route index element={settingUp ? <Navigate to="/setup" replace /> : <Home />} />
        {/* The last step stays on screen until Home is ready to take its place. */}
        <Route path="setup/:step?" element={<><SetupDone settingUp={settingUp} /><Setup /></>} />
        <Route element={<Allowed any={['ManageStaff']} />}>
          <Route path="warehouses/new" element={<WarehouseForm key="new" />} />
          <Route path="warehouses/:id/edit" element={<Edit of={WarehouseForm} />} />
        </Route>
        <Route path="more" element={<More />} />
        <Route path="warehouses" element={<Warehouses />} />
        <Route path="warehouses/:id" element={<WarehousePage />} />
        <Route element={<Allowed any={['MoveStock']} />}>
          <Route path="move-stock" element={<MoveStock />} />
          <Route path="correct-stock" element={<CorrectStock />} />
        </Route>
        <Route element={<Allowed any={['AddStockIn']} />}>
          <Route path="stock-in" element={<StockIn key="new" />} />
          <Route element={<Allowed any={['EditOld']} />}><Route path="stock-ins/:id/edit" element={<StockIn key="edit" />} /></Route>
        </Route>
        <Route element={<Allowed any={['SendTrucks']} />}>
          <Route path="send-truck" element={<SendTruck key="new" />} />
          <Route path="sell-stock" element={<SellStock />} />
          <Route element={<Allowed any={['EditOld']} />}><Route path="trucks/:id/edit" element={<SendTruck key="edit" />} /></Route>
        </Route>
        <Route path="stock-ins" element={<StockList />} />
        <Route path="stock-ins/:id" element={<StockInPage />} />
        <Route path="trucks/:id" element={<TruckPage />} />
        {(['workshops', 'people'] as const).map((path) => <Route key={path} path={path}>
          <Route element={<Allowed any={['EditPeople']} />}>
            <Route path="new" element={<PersonForm key="new" workshop={path === 'workshops'} />} />
            <Route path=":id/edit" element={<Edit of={PersonForm as ComponentType} />} />
          </Route>
          <Route element={<Allowed any={['Export']} />}><Route path=":id/statement" element={<Statement workshops={path === 'workshops'} />} /></Route>
          <Route index element={path === 'workshops' ? <Workshops /> : <People />} />
          <Route path=":id" element={<PersonPage workshops={path === 'workshops'} />} />
        </Route>)}
        <Route element={<Allowed any={['AddMoney']} />}>
          <Route path="money-in" element={<Money key="in" direction="in" />} />
          <Route path="money-out" element={<Money key="out" direction="out" />} />
          <Route path="wages/:id?" element={<Wages />} />
        </Route>
        <Route element={<Allowed any={['AddExpenses']} />}><Route path="expense" element={<Expense />} /></Route>
        <Route element={<Allowed any={['SeeBuyerBalances', 'SeeAdvance']} />}><Route path="balances" element={<Balances />} /></Route>
        <Route path="day-book" element={<DayBook />} />
        <Route path="slips" element={<Slips />} />
        <Route path="waiting" element={<Waiting />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="search" element={<SearchPage />} />
        <Route element={<Allowed any={['SeeProfit', 'SeeMoneyTotals']} />}>
          <Route path="reports" element={<Reports />} />
          <Route path="reports/stock" element={<StockReport />} />
        </Route>
        <Route element={<Allowed any={['Export']} />}><Route path="reports/business" element={<BusinessReport />} /></Route>
        <Route path="settings" element={<Settings />} />
        <Route path="settings/:page/:id?" element={<SettingsPages />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  </Suspense></ErrorBoundary>;
}
