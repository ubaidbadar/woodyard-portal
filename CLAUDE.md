# Base frontend

Core React 19 + TypeScript + Vite + Tailwind v4 project that other projects are cloned from. Keep it generic,
small and readable: everything here is reused, so a shortcut here is paid for in every project.

## Commands (yarn)
- `yarn dev` (port 3000) · `yarn typecheck` · `yarn lint` · `yarn test` · `yarn build` · `yarn verify` (all four checks)
- A change is done only when `yarn verify` passes. Tests are Vitest + Testing Library, next to the code (`*.test.tsx`); a behaviour change in `ui/`, `hooks/`, `auth/` or `config/` comes with a test. Lint includes the React Compiler
  rules, so a lint error usually means the compiler is skipping that component.

## Layout (`src/`)
- `ui/` design-system components (what other projects import). `ui/index.ts` is the barrel.
- `hooks/` reusable hooks · `hoc/` higher-order components (`withOverlay`) · `utils/` plain helpers (`store.ts`, `styles.ts`, `focus.ts`).
- `auth/` session store, `useAuth`, OAuth-return listener · `config/api.ts` axios client.
- `showcase/` the demo page rendered by `app.tsx`. It is documentation for `ui/`, not product code: delete or replace it in real projects.

## Naming
- Files and folders: lowercase `snake_case` (`date_picker.tsx`, `alert_modal/`).
- Exception: hook files and HOC files are camelCase: `useGet.ts`, `usePost.ts`, `withOverlay.tsx`.
- Components, hooks and types keep normal React names (`DatePicker`, `useGet`); one default-exported component per file.

## Standing preferences
- Small, single-purpose components. No duplicated code or markup: before writing anything, search `ui/`, `hooks/`, `utils/` for what already does it.
- Overlays (modal, drawer, sheet, confirm, alert) are always built with the `withOverlay` HOC, never with local `isOpen` state. See the `base-overlays` skill.
- Prefer the simplest thing that reads clearly. The owner finds heavy abstractions and long files "too much"; when a
  feature needs a new abstraction, say why instead of adding it silently.
- No manual `useMemo`/`useCallback`/`memo`: the React Compiler is on. See the `base-react-rules` skill. `build/react_compiler.test.ts` fails when it
  has to skip a component; it needs Babel 7 (with 8 it silently skips everything that has a default prop).
- Keep pages light: `features/light.test.tsx` counts the elements of a page and what one typed digit draws again. Form boxes live in `useFields`, icon-only
  buttons are `IconButton`/`RemoveButton`, people are `PersonLine`, end numbers `EndFigure`, and long lists `LongList` (all in `features/shared`). A row of a list is its own component and
  gets handlers that stay the same. Put a class on the thing itself instead of on a box around it.
- Styling uses design tokens only. The whole look is the `@theme` block in `src/index.css` (colors `canvas surface ink body muted subtle border accent`, status `danger/success/warning/info-<shade>`, radii `pill card panel control small chip`, shadows, fonts). Never inline a raw palette color, hex or `rounded-xl`; lint rejects it. See `base-ui-component`.
- Do not restyle or change Tailwind classes while doing logic work unless asked; styling changes are a separate pass.

## Skills in `.claude/skills/`
`base-ui-component` · `base-overlays` · `base-react-rules` · `base-data-forms-auth` · `base-new-project`
