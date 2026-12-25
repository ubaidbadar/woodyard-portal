import { useState } from 'react';

/** The boxes of a form in one state. `set` takes only what changed and never changes itself, so typing in one box leaves the others alone. */
export default function useFields<T extends object>(start: T | (() => T)) {
  const [values, setValues] = useState(start);
  const set = (part: Partial<T>) => setValues((old) => ({ ...old, ...part }));
  return [values, set] as const;
}
