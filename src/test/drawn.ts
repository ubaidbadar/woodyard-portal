/** What React keeps of one component between two drawings. */
interface Fiber { flags: number; type: unknown; alternate: Fiber | null; child: Fiber | null; sibling: Fiber | null }

const RAN = 1;
let names: string[] | undefined;
function visit(first: Fiber | null) {
  for (let f = first; f; f = f.sibling) {
    if (typeof f.type === 'function' && (!f.alternate || f.flags & RAN)) names!.push(f.type.name || '?');
    if (!f.alternate || f.alternate.child !== f.child) visit(f.child);
  }
}
// React tells its developer tools about every drawing. It looks for them once, so this file is the first one of the setup.
const nothing = () => {};
Object.assign(globalThis, { __REACT_DEVTOOLS_GLOBAL_HOOK__: {
  isDisabled: false, supportsFiber: true, inject: () => 1, onCommitFiberUnmount: nothing, onPostCommitFiberRoot: nothing,
  onCommitFiberRoot: (_id: number, root: { current: Fiber }) => { if (names) visit(root.current.child); },
} });

/** The names of the components that ran while `work` did its work. */
export async function drawnBy(work: () => Promise<unknown>) {
  const drawn: string[] = [];
  names = drawn;
  await work();
  names = undefined;
  return drawn;
}
