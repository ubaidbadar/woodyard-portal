import { useRef, useState } from 'react';
import { firebaseMessage } from '../auth/firebase_error';
import { UserError } from '../data/model';
import { useLanguage } from '../i18n/language';

/**
 * State of one save button: busy, and the last mistake with the box it belongs to. Entry forms keep typed values in
 * plain state because their totals change with every key; ui/Form stays for simple forms such as log in.
 */
export default function useSave() {
  const [state, setState] = useState<{ busy: boolean; error?: string; field?: string }>({ busy: false });
  const running = useRef(false);
  const { t } = useLanguage();

  async function save(work: () => Promise<unknown>, onDone?: () => void) {
    if (running.current) return;
    running.current = true;
    setState({ busy: true });
    try {
      await work();
      setState({ busy: false });
      onDone?.();
    } catch (error) {
      setState({ busy: false, error: firebaseMessage(error), field: error instanceof UserError ? error.field : undefined });
    } finally {
      running.current = false;
    }
  }
  // Translated here, not when it happened, so it follows the language.
  const message = state.error && t(state.error);
  /** The mistake under one box. Anything without a box is shown above the button. */
  const errorOf = (field: string) => (state.field === field ? message : undefined);
  /** Typing or choosing again takes the old message away. */
  const clear = () => { if (state.error) setState({ busy: false }); };
  return { busy: state.busy, error: message, errorOf, save, clear };
}
