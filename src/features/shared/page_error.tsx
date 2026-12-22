import { Link } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { Empty } from './parts';

/** One page broke: the menu stays, and the person can try again or go home. */
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useLanguage();
  return <Card role="alert"><Empty icon={TriangleAlert} title={t('This page could not open.')} text={t('Your records are safe. Try again.')}>
    <div className="mt-2 flex gap-2"><button className="btn btn-primary" onClick={reset}>{t('Try again')}</button><Link className="btn btn-outline" to="/" onClick={reset}>{t('Home')}</Link></div>
    <p className="mt-2 text-xs text-subtle" dir="ltr">{error.message}</p>
  </Empty></Card>;
}
