import ShowcaseHeader from './showcase/showcase_header';
import HeroSection from './showcase/hero_section';
import ButtonsSection from './showcase/buttons_section';
import FormControlsSection from './showcase/form_controls_section';
import NavigationSection from './showcase/navigation_section';
import StatusSection from './showcase/status_section';
import DateSection from './showcase/date_section';
import AccordionSection from './showcase/accordion_section';
import OverlaysSection from './showcase/overlays_section';
import ErrorBoundarySection from './showcase/error_boundary_section';

export default function App() {
  return (
    <div className="min-h-dvh bg-canvas font-body text-ink selection:bg-accent/20">
      <ShowcaseHeader />

      <main className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-8 sm:px-6">
        <HeroSection />
        <ButtonsSection />
        <FormControlsSection />
        <NavigationSection />
        <StatusSection />
        <DateSection />
        <AccordionSection />
        <OverlaysSection />
        <ErrorBoundarySection />
      </main>

      <footer className="mt-20 border-t border-border bg-surface py-8 text-center text-xs text-muted">
        <p>Frontend Design System &bull; Built with React 19 & Tailwind CSS</p>
      </footer>
    </div>
  );
}
