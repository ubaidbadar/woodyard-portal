import { languageStore } from '../../i18n/language';
import { toast } from '../../ui';

/** For a switch or a tick that saves by itself: it says so when that did not work. */
export const saveNow = (work: Promise<unknown>) => void work.catch(() => toast.error(languageStore.get().t('Could not save. Try again.')));
