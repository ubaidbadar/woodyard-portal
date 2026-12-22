import { Outlet } from 'react-router';
import { Lock } from 'lucide-react';
import type { Permission } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Empty, Panel } from '../shared/parts';
import { useWorkspace } from './workspace';

/** The routes inside need at least one of these permissions, also when their address is typed by hand. */
export default function Allowed({ any }: { any: Permission[] }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  if (any.some(can)) return <Outlet />;
  return <Page title={t('Not available')} back="/"><Panel><Empty icon={Lock} title={t('Not available')} text={t('Ask the owner to turn this on for you.')} /></Panel></Page>;
}
