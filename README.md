# base-frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 base project: a design system (`src/ui`), shared hooks, an API client
and an auth session store, meant to be cloned into new projects.

```
yarn dev         # http://localhost:3000
yarn typecheck   # tsc --noEmit
yarn lint        # eslint (includes the React Compiler rules)
yarn build
```

The look is defined entirely by the design tokens in `src/index.css` (`@theme`). `src/showcase` is the demo page.
Conventions for working in this repo are in `CLAUDE.md` and `.claude/skills/`.
