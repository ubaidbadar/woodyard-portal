/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the backend API, including the /api/v1 prefix. Public: it is inlined into the bundle. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
