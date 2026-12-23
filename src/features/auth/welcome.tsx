import { Link } from 'react-router';
import { Banknote, Warehouse } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import AuthFrame from './auth_frame';
import GoogleButton from './google_button';

const points = [
  [Warehouse, 'Every warehouse, every city', 'See stock in munn and kg for each warehouse.'],
  [Banknote, 'Advance and ledger for everyone', 'Workshops, labourers, buyers and truck owners.'],
] as const;

/** The first page of someone new. */
export default function Welcome() {
  const { t } = useLanguage();
  return <AuthFrame title={t('Welcome')} hint={t('Free to use. Set up takes a few minutes.')}
    promise={['Your sawdust business in one clear book', 'Stock, advances, labour, trucks and money. Works without internet.']}>
    <div className="space-y-5">
      {points.map(([Icon, title, text]) => <div key={title} className="flex items-center gap-3">
        <span className="icon-tile"><Icon aria-hidden="true" /></span>
        <p className="min-w-0"><b className="block text-[0.9375rem] text-ink">{t(title)}</b><span className="sub">{t(text)}</span></p>
      </div>)}
      <div className="space-y-2.5">
        <Link to="/create-account" className="btn btn-primary btn-large">{t('Create account')}</Link>
        <GoogleButton />
        <Link to="/login" className="btn btn-outline btn-large">{t('I already have an account')}</Link>
      </div>
    </div>
  </AuthFrame>;
}
