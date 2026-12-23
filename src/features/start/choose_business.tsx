import { ChevronRight } from 'lucide-react';
import { initials } from '../../data/format';
import type { Role } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import AuthFrame from '../auth/auth_frame';
import LogOutButton from '../shared/log_out_button';

export interface MyBusiness { id: string; name: string; role: Role; detail: string }

export default function ChooseBusiness({ list, onChoose }: { list: MyBusiness[]; onChoose: (id: string) => void }) {
  const { t } = useLanguage();
  return <AuthFrame title={t('Choose business')} hint={t('One login can open more than one business. Records of each business stay separate.')} action={<LogOutButton />}>
    <div className="space-y-3">
      {list.map((b) => <button key={b.id} type="button" onClick={() => onChoose(b.id)}
        className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-4 text-start shadow-card transition-colors hover:border-action hover:bg-tint">
        <span className="avatar size-11" aria-hidden="true">{initials(b.name)}</span>
        <span className="min-w-0 flex-1"><b className="block text-ink">{b.name}</b><span className="sub">{b.detail || t(b.role)}</span></span>
        <ChevronRight aria-hidden="true" className="flip text-muted" />
      </button>)}
    </div>
  </AuthFrame>;
}
