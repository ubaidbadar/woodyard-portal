# WoodYard Portal

React 19, TypeScript, Vite and Tailwind 4 web portal for the existing WoodYard Firebase data model. The design system and the project's CLAUDE.md conventions are retained.

## Run

1. Register a web app in the same Firebase project used by the Android application.
2. Copy `.env.example` to `.env.local` and fill in the web app configuration (public Firebase identifiers, **not** private keys).
3. Enable Email/Password and Google authentication, and authorize the portal's domain in Firebase Authentication. Keep the Android repository's Firestore rules deployed.
4. Run `yarn install`, `yarn verify` and `yarn dev`.

The initial portal provides existing-account login (phone/email and Google), password reset, a business picker, and owner-only live overview, warehouses, workshops, people, ledgers and recent day book. It does not create financial entries, edit business data, or grant staff web access yet. Mobile remains the source of accounting writes and workspace creation; this avoids inconsistent postings or duplicate counters. The app deliberately does not loosen Firestore rules.

Firebase SDK manages persistence/token refresh. `src/hooks/useFirestore.ts` owns live subscriptions, key-based stale response protection, errors and retry; document and collection hooks build on it. Existing generic HTTP hooks remain available and use the current Firebase ID token.

No deployment or production Firebase configuration is included.
