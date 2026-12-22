import { Link } from 'react-router';
import { Check, ChevronRight } from 'lucide-react';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import Page from '../shared/page';
import { Notice } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** A new business: details are done, then the first warehouse, then labour. After that Home opens. */
export default function Setup({ hasLabour }: { hasLabour: boolean }) {
  const { t } = useLanguage();
  const { warehouses, repo, business } = useWorkspace();
  const { busy, error, save } = useSave();
  const steps = [
    { title: 'Business details', hint: 'Name, office address', done: true, to: '' },
    { title: 'Add your first warehouse', hint: 'City, name, who is in charge', done: warehouses.length > 0, to: '/warehouses/new' },
    { title: 'Add labour', hint: 'Name, phone, photo, city', done: hasLabour, to: '/people/new?type=Labourer' },
  ];
  const next = steps.findIndex((step) => !step.done);
  return <Page title={business.name} subtitle={t('Let us get started')} home plain
    actions={warehouses.length > 0 && <button className="btn btn-outline" disabled={busy} aria-busy={busy} onClick={() => save(repo.skipOnboarding)}>{t('Skip')}</button>}>
    <div className="max-w-xl space-y-4">
      <p className="text-muted">{t('3 small steps to get your business ready.')}</p>
      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">{steps.map((step) => <span key={step.title} className={`h-1.5 rounded-pill ${step.done ? 'bg-action' : 'bg-border'}`} />)}</div>
      <Card padding="sm">
        {steps.map((step, i) => {
          const inside = <>
            <span aria-hidden="true" className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-on-accent ${step.done || i === next ? 'bg-action' : 'bg-subtle'}`}>{step.done ? <Check /> : i + 1}</span>
            <span className="min-w-0 flex-1"><span className={`block font-bold ${step.done ? 'text-muted line-through' : 'text-ink'}`}>{t(step.title)}</span><span className="sub">{t(step.hint)}</span></span>
            {step.done ? <span className="text-sm font-semibold text-accent">{t('Done')}</span> : <ChevronRight aria-hidden="true" className="flip text-muted" />}
          </>;
          return step.done ? <div key={step.title} className="row">{inside}</div> : <Link key={step.title} to={step.to} className="row" aria-current={i === next}>{inside}</Link>;
        })}
      </Card>
      {error && <Notice tone="bad">{error}</Notice>}
    </div>
  </Page>;
}
