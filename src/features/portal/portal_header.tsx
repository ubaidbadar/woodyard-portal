import { ChevronsUpDown } from 'lucide-react';
import LogoutAction from './logout_action';
import Brand from '../shared/brand';
import ThemeSwitch from '../shared/theme_switch';
import usePortalNavigation from './usePortalNavigation';

export default function PortalHeader({ name }: { name?: string }) {
  const { switchBusiness } = usePortalNavigation();
  return <header className="sticky top-0 z-10 border-b border-line bg-surface">
    <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4 sm:px-7">
      <Brand compact={Boolean(name)} />
      {name && <button aria-label={`Switch business, ${name}`} title="Switch business" onClick={switchBusiness}
        className="flex min-w-0 items-center gap-2 rounded-control bg-canvas px-3 py-2.5 text-sm font-semibold hover:bg-tint">
        <span className="truncate">{name}</span><ChevronsUpDown aria-hidden="true" />
      </button>}
      <div className="ms-auto flex shrink-0 items-center">
        <ThemeSwitch />
        <LogoutAction />
      </div>
    </div>
  </header>;
}
