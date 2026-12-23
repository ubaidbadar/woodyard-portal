/**
 * Google's own login, drawn by the browser: a card that comes up by itself, and the account dialog at the top centre
 * after a click on the Google button (FedCM). Browsers that cannot do this get Google's window instead.
 */
interface GoogleId {
  initialize: (options: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
  renderButton: (place: HTMLElement, options: Record<string, unknown>) => void;
}
const google = () => (window as Window & { google?: { accounts: { id: GoogleId } } }).google?.accounts.id;

/** The web client of the WoodYard Google project, the same one the Android app logs in with. Public, not a secret. */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '279778828871-22cm93s65fufjh22od39tiig2kbq4e6m.apps.googleusercontent.com';

let script: Promise<void> | undefined;
const load = () => script ??= new Promise((resolve, reject) => {
  const tag = document.createElement('script');
  tag.src = 'https://accounts.google.com/gsi/client';
  tag.async = true;
  tag.onload = () => resolve();
  tag.onerror = () => { script = undefined; tag.remove(); reject(); };
  document.head.append(tag);
});

let receive: ((idToken: string) => void) | null = null;
let ready = false;

/**
 * Shows the card and puts Google's button into `place`. `onReady` says that Google accepted this site and its button can
 * take the clicks. Returns what takes it all away again.
 */
export function showGoogle(place: HTMLElement, onToken: (idToken: string) => void, onReady: () => void) {
  receive = onToken;
  const watch = new ResizeObserver(() => {
    // Google leaves its frame empty for a site it does not know; ours keeps opening the window then.
    const frame = place.querySelector('iframe');
    if (!frame || frame.offsetHeight < 20) return;
    frame.tabIndex = -1;
    watch.disconnect();
    onReady();
  });
  void load().then(() => {
    const id = google();
    if (!id || receive !== onToken) return;
    if (!ready) {
      // Never logs in by itself: the person always chooses the account.
      id.initialize({ client_id: CLIENT_ID, auto_select: false, button_auto_select: false, cancel_on_tap_outside: false, context: 'signin', itp_support: true,
        use_fedcm_for_prompt: true, use_fedcm_for_button: true, callback: (answer: { credential: string }) => receive?.(answer.credential) });
      ready = true;
    }
    id.renderButton(place, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(400, Math.round(place.offsetWidth)) });
    watch.observe(place);
    place.querySelectorAll('iframe, div').forEach((part) => watch.observe(part));
    id.prompt();
  }).catch(() => { /* Blocked or offline: the button still opens the window. */ });
  return () => {
    watch.disconnect();
    if (receive !== onToken) return;
    receive = null;
    google()?.cancel();
  };
}
