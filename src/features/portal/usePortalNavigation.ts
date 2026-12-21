import { useNavigate, useLocation, useNavigationType } from 'react-router';
import { pages, type Page } from './navigation';

// History stores IDs only. Access is checked against live membership on every visit.
export default function usePortalNavigation() {
  const { state, pathname } = useLocation();
  const navigate = useNavigate();
  const action = useNavigationType();
  const page = pages.find(item => item.id === state?.page)?.id ?? 'overview';
  const business = typeof state?.business === 'string' ? state.business : undefined;
  const ledger = typeof state?.ledger === 'string' ? state.ledger : undefined;
  return {
    business, page, ledger,
    direction: action === 'POP' ? 'back' : 'forward',
    open: (id: string) => navigate(pathname, { state: { business: id } }),
    switchBusiness: () => navigate(pathname),
    visit: (next: Page) => {
      if (page !== next || ledger) void navigate(pathname, { state: { business, page: next } });
    },
    openLedger: (id: string) => navigate(pathname, { state: { business, page, ledger: id } }),
    back: () => navigate(-1),
  };
}
