export function firebaseErrorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}

export function isRevokedAccount(error: unknown) {
  return ['auth/user-disabled', 'auth/user-not-found', 'auth/user-token-expired', 'auth/invalid-user-token']
    .includes(firebaseErrorCode(error));
}

export function firebaseMessage(error: unknown) {
  switch (firebaseErrorCode(error)) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Incorrect phone, email or password.';
    case 'auth/user-disabled': return 'This account is disabled.';
    case 'auth/network-request-failed':
    case 'unavailable': return 'Check your internet connection and try again.';
    case 'auth/weak-password': return 'At least 6 letters or numbers.';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code': return 'This link is too old or was already used. Send a new one.';
    case 'auth/too-many-requests': return 'Too many attempts. Try again later.';
    case 'auth/invalid-email': return 'Type an email like name@gmail.com.';
    case 'auth/requires-recent-login': return 'For safety, log out and log in again first.';
    case 'auth/email-already-in-use':
    case 'auth/account-exists-with-different-credential': return 'This email already has an account. Log in with your password.';
    case 'auth/cancelled-popup-request':
    case 'auth/popup-closed-by-user': return 'Google sign-in was cancelled.';
    case 'auth/popup-blocked': return 'Allow pop-ups to sign in with Google.';
    case 'permission-denied': return 'You do not have access to these records.';
    default: return error instanceof Error && !firebaseErrorCode(error) ? error.message : 'Something went wrong. Try again.';
  }
}
