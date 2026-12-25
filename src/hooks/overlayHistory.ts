/**
 * Lets the browser's (or phone's) Back button close the open pop-up instead of leaving the page. An open pop-up owns one
 * extra history entry with the same address, marked in `history.state`; closing it any other way takes that entry out again.
 */
interface Open { id: string; close: () => void }
const open: Open[] = [];
let ids = 0;
/** Set while this file itself goes back, so the pop-up underneath does not close too. */
let own = false;

const mark = () => (window.history.state as { overlay?: string } | null)?.overlay;

function onPopState() {
  if (own) { own = false; return; }
  const top = open.at(-1);
  if (top && mark() !== top.id) { open.pop(); top.close(); }
  // An entry left behind by a pop-up whose link opened another page: skip over it.
  else if (!top && mark()) window.history.back();
}

/** Call when a pop-up opens; returns what to call when it closes. */
export function holdBack(close: () => void) {
  const entry: Open = { id: `${Date.now()}-${++ids}`, close };
  if (!open.length && ids === 1) window.addEventListener('popstate', onPopState);
  open.push(entry);
  window.history.pushState({ ...(window.history.state as object | null), overlay: entry.id }, '');
  return () => {
    const at = open.indexOf(entry);
    if (at < 0) return;
    open.splice(at, 1);
    // After the click is handled: a link in the pop-up may just have opened another page, which must stay open.
    window.setTimeout(() => {
      if (mark() !== entry.id) return;
      own = true;
      window.history.back();
    });
  };
}

/** Runs `then` once the pop-up that was just closed has left the history, so going back from the page does not collide with it. */
export function afterClosing(then: () => void) {
  if (mark()) window.addEventListener('popstate', () => window.setTimeout(then), { once: true });
  else then();
}
