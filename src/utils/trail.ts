/**
 * The pages of this visit that lie behind the current one. The browser does not tell, and without it "back" can only
 * guess. Kept for the tab, so a reload does not forget them.
 */
interface Step { key: string; path: string }
const KEY = 'woodyard-trail';

function read(): { steps: Step[]; at: number } {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? '') as { steps: Step[]; at: number };
    if (Array.isArray(kept.steps)) return kept;
  } catch { /* nothing kept */ }
  return { steps: [], at: 0 };
}
let trail = read();

/** Told of every change of page, in the way it happened. */
export function record(key: string, path: string, how: 'PUSH' | 'REPLACE' | 'POP') {
  const same = (step?: Step) => step?.key === key && step.path === path;
  if (same(trail.steps[trail.at])) return;
  if (how === 'PUSH') trail = { steps: [...trail.steps.slice(Math.max(0, trail.at - 49), trail.at + 1), { key, path }], at: Math.min(trail.at, 49) + 1 };
  else if (how === 'REPLACE') trail.steps[trail.at] = { key, path };
  else {
    const found = trail.steps.findIndex(same);
    trail = found < 0 ? { steps: [{ key, path }], at: 0 } : { steps: trail.steps, at: found };
  }
  if (!trail.steps.length) trail = { steps: [{ key, path }], at: 0 };
  try { sessionStorage.setItem(KEY, JSON.stringify(trail)); } catch { /* private window */ }
}

/** The page one step back, if it was one of ours. */
export const previousPath = () => trail.steps[trail.at - 1]?.path ?? null;
export const position = () => trail.at;
/** Whether pages lie ahead too: this one was reached with Back. */
export const cameBack = () => trail.at < trail.steps.length - 1;
/** How many steps back Home is; 0 when it is not behind us. */
export function stepsToHome() {
  for (let i = trail.at - 1; i >= 0; i--) if (trail.steps[i]!.path === '/') return trail.at - i;
  return 0;
}

/** A jump of several pages back, and the page that then takes the place of the one landed on. */
export const jump: { goal: number | null; then?: string } = { goal: null };
