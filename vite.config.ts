import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import onePathIcons from './src/build/one_path_icons.ts';

const fake = (name: string) => fileURLToPath(new URL(`./src/test/${name}.ts`, import.meta.url));
/** `yarn demo` shows every page with sample records: Firebase is replaced by a small in-memory copy. */
const demo = {
  name: 'demo',
  config: () => ({ resolve: { alias: { 'firebase/firestore': fake('fake_firestore'), 'firebase/auth': fake('fake_auth'), 'firebase/app': fake('fake_auth') } } }),
  // Before the page is read, so `yarn build --mode demo` starts with the sample records too.
  transformIndexHtml: { order: 'pre' as const, handler: (html: string) => html.replace('/src/main.tsx', '/src/demo.tsx') },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), onePathIcons(), ...(mode === 'demo' ? [demo] : [])],
  server: {
    port: 3000,
    host: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    testTimeout: 15_000,
  },
}));
