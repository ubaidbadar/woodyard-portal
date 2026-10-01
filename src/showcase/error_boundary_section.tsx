import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Badge, Button, Card, ErrorBoundary } from '../ui';
import Section from './section';

export default function ErrorBoundarySection() {
  const [shouldCrash, setShouldCrash] = useState(false);

  return (
    <Section title="Error Boundary Resilience" aside={<Badge variant="warning">Crash Recovery</Badge>}>
      <Card className="space-y-4">
        <p className="text-sm text-text">
          Test how the design system isolates runtime rendering exceptions without unmounting the rest of your
          application tree:
        </p>

        <div className="flex gap-3">
          <Button variant={shouldCrash ? 'secondary' : 'danger'} onClick={() => setShouldCrash((prev) => !prev)}>
            {shouldCrash ? 'Reset Simulated Crash' : 'Simulate Runtime Exception'}
          </Button>
        </div>

        {/* Keyed so that toggling the crash off also gives the boundary a fresh start. */}
        <ErrorBoundary
          key={String(shouldCrash)}
          onReset={() => setShouldCrash(false)}
          fallback={(props) => <CrashFallback {...props} />}
        >
          <BuggyWidget shouldCrash={shouldCrash} />
        </ErrorBoundary>
      </Card>
    </Section>
  );
}

function BuggyWidget({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) {
    throw new Error('This is a simulated rendering crash to verify ErrorBoundary resilience!');
  }
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-xs font-medium text-green-800">
      Widget rendering healthy and nominal.
    </div>
  );
}

function CrashFallback({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle size={16} /> Caught by ErrorBoundary
      </div>
      <p className="mt-1 text-xs text-red-700">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
      >
        Recover Component
      </button>
    </div>
  );
}
