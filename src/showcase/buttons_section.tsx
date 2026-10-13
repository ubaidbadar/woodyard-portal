import type { ReactNode } from 'react';
import { ChevronRight, Edit, Heart, Send, Share2, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Card, toast } from '../ui';
import Section from './section';
import DeleteStemAlert from './overlays/delete_stem_alert';

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'premium', 'text'] as const;

export default function ButtonsSection() {
  return (
    <Section title="Buttons" aside={<Badge variant="primary">Plain elements + btn classes</Badge>}>
      <Card className="space-y-6">
        <DemoRow title="Variants">
          {VARIANTS.map((variant) => (
            <button key={variant} type="button" className={`btn btn-${variant} capitalize`}>
              {variant}
            </button>
          ))}
        </DemoRow>

        <DemoRow title="States">
          <button type="button" className="btn btn-primary" disabled aria-busy>
            Saving
          </button>
          <button type="button" className="btn btn-outline" disabled aria-busy>
            <Send aria-hidden="true" /> Sending
          </button>
          <button type="button" className="btn btn-primary" disabled>
            Disabled
          </button>
          <a href="/docs" className="btn btn-outline" aria-disabled="true" tabIndex={-1}>
            Disabled link
          </a>
        </DemoRow>

        <DemoRow title="Sized by font-size">
          <button type="button" className="btn btn-primary text-xs">
            <Send aria-hidden="true" /> text-xs
          </button>
          <button type="button" className="btn btn-primary">
            <Sparkles aria-hidden="true" /> Default
          </button>
          <button type="button" className="btn btn-primary text-base">
            text-base <ChevronRight aria-hidden="true" />
          </button>
          <a href="#buttons" className="btn btn-outline text-lg">
            A link
          </a>
          <label className="btn btn-ghost">
            A label (file input)
            <input type="file" className="sr-only" />
          </label>
        </DemoRow>

        <DemoRow title="Icon Buttons (btn-icon)">
          <button type="button" className="btn btn-ghost btn-icon text-xs" aria-label="Like" onClick={() => toast.info('Liked!')}>
            <Heart aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-outline btn-icon" aria-label="Share" onClick={() => toast.info('Share clicked')}>
            <Share2 aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-secondary btn-icon" aria-label="Edit">
            <Edit aria-hidden="true" />
          </button>
          <DeleteStemAlert
            component={({ open }) => (
              <button type="button" className="btn btn-danger btn-icon text-base" aria-label="Delete" onClick={open}>
                <Trash2 aria-hidden="true" />
              </button>
            )}
          />
        </DemoRow>
      </Card>
    </Section>
  );
}

function DemoRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="h6 uppercase tracking-wider text-muted">{title}</h3>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
