import { lazy, useState, type ComponentType } from 'react';

/**
 * React.lazy that can be loaded ahead with `load()`. Once loaded it shows at once: React.lazy itself always shows its
 * fallback for a moment, which is seen as a flicker.
 */
export default function lazyPage<Props extends object>(source: () => Promise<{ default: ComponentType<Props> }>) {
  let ready: ComponentType<Props> | undefined;
  const load = () => source().then((module) => { ready = module.default; return module; });
  // React.lazy remembers a failure for good, so after one the next try gets a new one.
  const make = () => lazy(() => load().catch((error: unknown) => { Lazy = make(); throw error; })) as unknown as ComponentType<Props>;
  let Lazy = make();
  function Page(props: Props) {
    // Chosen once per visit, so a page never starts over when its file arrives.
    const [Shown] = useState<ComponentType<Props>>(() => ready ?? Lazy);
    return <Shown {...props} />;
  }
  return Object.assign(Page, { load: () => load().then(() => {}, () => { /* Tried again when it is opened. */ }) });
}
