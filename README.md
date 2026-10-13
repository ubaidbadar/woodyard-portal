# base-frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 base project: a design system (`src/ui`), shared hooks, an API client
and an auth session store, meant to be cloned into new projects.

## Requirements

- Node `>=22.12` (required by Vitest 5; developed on Node 24)
- Yarn 1 (`yarn@1.22.22`, pinned in `package.json`)

## Setup

```
yarn install
cp .env.example .env    # optional: only VITE_API_URL, defaults to http://localhost:5001/api/v1
yarn dev                # http://localhost:3000 (also served on the LAN: `server.host` is on)
```

`VITE_*` variables are inlined into the browser bundle and are therefore public. Never put a secret in one.

## Commands

| Command | What it does |
|---|---|
| `yarn dev` | dev server on port 3000 |
| `yarn typecheck` | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`) |
| `yarn lint` | ESLint: typescript-eslint, React Hooks + React Compiler rules, design-token rules |
| `yarn test` / `yarn test:watch` | Vitest + Testing Library in jsdom (`src/**/*.test.ts(x)`) |
| `yarn build` / `yarn preview` | production build to `dist/`, and serving it locally |
| `yarn verify` | typecheck, lint, test and build in sequence: run it before every commit |

## Layout

```
src/ui        design-system components (the barrel is ui/index.ts)
src/hooks     reusable hooks (useGet, usePost, useShow, useAnchoredPosition, …)
src/hoc       withOverlay
src/utils     store, focus and style helpers
src/auth      session store, useAuth, AuthListener
src/config    axios client
src/showcase  demo page rendered by app.tsx: documentation for ui/, not product code
src/test      test setup
```

The look is defined entirely by the design tokens in `src/index.css` (`@theme`). Conventions for working in this repo
are in `CLAUDE.md` and `.claude/skills/`; starting a new project from this base is described in
`.claude/skills/base-new-project`.

## Browser support

Tailwind CSS v4 sets the floor: Chrome 111+, Firefox 128+, Safari 16.4+. Newer CSS used here degrades without breaking:
`@starting-style` and `interpolate-size` (enter and accordion animations simply do not play), `<details name>`
(accordion items stop being exclusive), `:user-invalid`.

## Testing

Tests live next to the code. They cover the store, the session, the API client interceptors, `useGet`/`usePost`
(including request races and double submits), the overlays (focus, Escape, scroll lock, stacking), `Form`, the
interactive components, and an axe scan of the whole showcase page. jsdom has no layout engine, so colour contrast,
positioning of popovers and CSS animations are not covered by tests: check those in a browser.

## Known limitations

- **Contrast.** `accent` (#D9A441) on `surface` is 2.1:1 and `border` on `surface` is 1.1:1, so accent-coloured text,
  the focus outline, the `secondary` button and control borders are below WCAG AA (4.5:1 text, 3:1 UI). `subtle` is
  2.4:1 and is only suitable for placeholders. Fixing this is a token change in `src/index.css`.
- **Dialogs** move, trap and restore focus, but have no accessible name (`aria-labelledby`) and `Modal` has no
  `aria-modal`. `Tooltip` content is not linked to its trigger with `aria-describedby`.
- **Calendar** has no arrow-key grid navigation: every day is a tab stop.
- **Auth.** The token is kept in `localStorage`, which any script on the page can read. `src/auth/types.ts` and
  `AuthListener` still model the original app (social accounts, brand fields): reshape or remove them per project.
- **API client.** No request timeout is set, and `VITE_API_URL` silently falls back to localhost when unset.
- **Tooling.** `typescript` stays on 6.x until `typescript-eslint` supports 7; `react-router` stays on 7.x (8 is not
  evaluated); `eslint-plugin-jsx-a11y` is not installed because it does not support ESLint 10 yet. Yarn 1 is in
  maintenance mode. There is no formatter and no CI workflow.
