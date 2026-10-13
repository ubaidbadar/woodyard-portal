import { Sparkles } from 'lucide-react';
import { AccentWord, FloatingElement, Tag, toast } from '../ui';
import MasteringDrawer from './overlays/mastering_drawer';
import RoomConfigModal from './overlays/room_config_modal';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden rounded-panel border border-border bg-hero p-6 sm:p-10 shadow-card">
      <div className="max-w-2xl space-y-4">
        <Tag>Component & Pattern Showcase</Tag>
        <h1>
          Modern, Clean & Responsive <AccentWord>Components</AccentWord>
        </h1>
        <p className="text-base text-body sm:text-lg">
          Every component below has been refactored for React 19: ref forwarding, direct Context, elimination of
          state synchronization effects, form action status integration, and strict accessibility.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="button" className="btn btn-primary" onClick={() => toast.success('Welcome to the design system!')}>
            <Sparkles aria-hidden="true" />
            Trigger Toast
          </button>
          <RoomConfigModal
            component={({ open }) => (
              <button type="button" className="btn btn-outline" onClick={open}>
                Open Demo Modal
              </button>
            )}
          />
          <MasteringDrawer
            component={({ open }) => (
              <button type="button" className="btn btn-premium" onClick={open}>
                Open Drawer
              </button>
            )}
          />
        </div>
      </div>

      <FloatingElement x="80%" y="15%" duration={5}>
        <div className="flex items-center gap-2">
          <Sparkles className="text-accent" aria-hidden="true" />
          <span className="text-xs font-semibold text-ink">React 19 Compiler</span>
        </div>
      </FloatingElement>
    </section>
  );
}
