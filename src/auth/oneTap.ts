/** Google's own "Continue as ..." card. It shows by itself on the login page and opens no other window. */
interface GoogleId {
  initialize: (options: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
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
  tag.onerror = () => { script = undefined; reject(); };
  document.head.append(tag);
});

let receive: ((idToken: string) => void) | null = null;
let ready = false;

/** Shows the card and hands over the chosen account's token. Returns what takes the card away again. */
export function showOneTap(onToken: (idToken: string) => void) {
  receive = onToken;
  void load().then(() => {
    if (receive !== onToken) return;
    if (!ready) {
      // Never logs in by itself: the person always taps their account.
      google()?.initialize({ client_id: CLIENT_ID, auto_select: false, cancel_on_tap_outside: false, context: 'signin', itp_support: true, use_fedcm_for_prompt: true,
        callback: (answer: { credential: string }) => receive?.(answer.credential) });
      ready = true;
    }
    google()?.prompt();
  }).catch(() => { /* Blocked or offline: the Google button is still there. */ });
  return () => {
    if (receive !== onToken) return;
    receive = null;
    google()?.cancel();
  };
}
