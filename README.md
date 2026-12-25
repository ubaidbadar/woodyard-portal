# WoodYard Portal

React 19, TypeScript, Vite and Tailwind 4 web portal for the existing WoodYard Firebase data model. The design system and the project's CLAUDE.md conventions are retained.

## Run

1. Register a web app in the same Firebase project used by the Android application.
2. Copy `.env.example` to `.env.local` and fill in the web app configuration (public Firebase identifiers, **not** private keys).
3. Enable Email/Password and Google authentication, and authorize the portal's domain in Firebase Authentication. Keep the Android repository's Firestore rules deployed.
4. Run `yarn install`, `yarn verify` and `yarn dev`.

The portal does everything the Android app does for the office: stock in, trucks, payments, wages, expenses, stock moves and corrections, people, workshops and warehouses, balances, reports, day book, slips, reminders, staff and settings, in English and Urdu. Staff log in too and see what their permissions allow. New accounts and businesses can be made here.

## How it is built

- `src/data/` is the business logic without any page: `postings.ts` (what each save changes), `repo.ts` (one batch per save, with the same documents, fields and `effects` as the Android app, so either can cancel the other's entries), `read.ts`, `reports.ts`, `print.ts`, `xlsx.ts`. **`postings.ts` mirrors the app's `Postings.kt`: change both together.**
- `src/features/workspace/` opens a business and holds the two panes and the floating bar; each other folder in `features/` is one part of the app.
- `src/i18n/urdu.json` is a copy of the app's Urdu words; `urdu_web.json` holds words only the web uses.
- One layout everywhere, the phone app's. From 900 px (`--breakpoint-wide`, `WIDE` in `panes.ts`) the app stands on the left and the page opened from it on the right (`shell.tsx`, `panes.ts`).
- The PDF for WhatsApp is the printed paper as one picture (`print_report.tsx`, `data/pdf.ts`); `html-to-image` draws it and is fetched only when a PDF is sent.
- `yarn demo` opens every page with sample records and no Firebase project.

Records are cached in the browser, so entries can be added without internet and are sent later. The Android repository's `firestore.rules` and indexes must be deployed; the portal adds none.

Pushing to `main` publishes to Firebase Hosting.
