import { useRef, useState } from 'react';
import { firebaseMessage } from '../auth/firebase_error';
import { UserError } from '../data/model';
import { useLanguage } from '../i18n/language';

/** The longest time between the two clicks of a double click. */
const SECOND_CLICK = 500;

/** What is still wrong in each box, or false. Worked out on every render, so a message goes away when its box is right. */
export type Problems = Record<string, string | false | null | undefined>;

/** Brings the first mistake on screen and puts the cursor in its box. */
function showMistake() {
  requestAnimationFrame(() => {
    const first = [...document.querySelectorAll<HTMLElement>('[aria-invalid="true"], [role="alert"]')].find((found) => found.offsetParent);
    first?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    if (first?.matches('input, select, button')) first.focus({ preventScroll: true });
  });
}

/**
 * One save button: busy, and the mistakes with the boxes they belong to. `problems` are the checks a form can do itself;
 * they show all together after the first try. What only the save can find (a phone that exists) comes as a UserError.
 */
export default function useSave(problems: Problems = {}) {
  const [state, setState] = useState<{ busy: boolean; error?: string; field?: string }>({ busy: false });
  const [tried, setTried] = useState(false);
  const running = useRef(false);
  const last = useRef<{ button: Element | null; at: number }>({ button: null, at: 0 });
  const { t } = useLanguage();
  const wrong = Object.entries(problems).filter((entry): entry is [string, string] => !!entry[1]);

  async function save(work: () => Promise<unknown>, onDone?: () => void) {
    const button = document.activeElement;
    if (running.current || (last.current.button === button && Date.now() - last.current.at < SECOND_CLICK)) return;
    if (wrong.length) {
      setTried(true);
      return showMistake();
    }
    running.current = true;
    setState({ busy: true });
    try {
      await work();
      // Done before the second click of a double click: that click must not save it again.
      last.current = { button, at: Date.now() };
      setState({ busy: false });
      setTried(false);
      if (onDone) onDone();
    } catch (error) {
      setState({ busy: false, error: firebaseMessage(error), field: error instanceof UserError ? error.field : undefined });
      showMistake();
    }
    // Not in a `finally`, and no `?.` above: the React Compiler skips a hook that has them around a `try`.
    running.current = false;
  }
  // Translated here, not when it happened, so it follows the language.
  const message = state.error && t(state.error);
  /** The mistake under one box. Anything without a box is shown above the button. */
  const errorOf = (field: string) => (tried && problems[field] ? t(problems[field]) : state.field === field ? message : undefined);
  /** Typing or choosing again takes the old message away. */
  const clear = () => { last.current.button = null; if (state.error) setState({ busy: false }); };
  // `wrongNow`: the first mistake, wherever its box is, in English.
  return { busy: state.busy, error: message, errorOf, save, clear, wrongNow: tried ? wrong[0]?.[1] : undefined };
}
export type Save = ReturnType<typeof useSave>;
