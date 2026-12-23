import type { ComponentType } from 'react';
import { Navigate, useParams } from 'react-router';
import type { Permission } from '../../data/model';
import { useWorkspace } from '../workspace/workspace';
import Account from './account';
import Appearance from './appearance';
import { Backup, History } from './backup';
import BusinessSettings from './business';
import { Cities, ExpenseTypes, Rates, Units } from './lists';
import PeopleTypes from './people_types';
import Staff from './staff';

const pages: Record<string, { page: ComponentType; needs?: Permission }> = {
  business: { page: BusinessSettings, needs: 'ManageStaff' }, appearance: { page: Appearance }, 'people-types': { page: PeopleTypes, needs: 'ManageStaff' },
  account: { page: Account }, history: { page: History }, backup: { page: Backup, needs: 'Export' }, units: { page: Units, needs: 'ManageStaff' },
  'expense-types': { page: ExpenseTypes, needs: 'ManageStaff' }, cities: { page: Cities }, rates: { page: Rates, needs: 'EditPeople' }, staff: { page: Staff, needs: 'ManageStaff' },
};

export default function SettingsPages() {
  const { page = '' } = useParams();
  const { can } = useWorkspace();
  const found = pages[page];
  if (!found || (found.needs && !can(found.needs))) return <Navigate to="/settings" replace />;
  return <found.page />;
}
