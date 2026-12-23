import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import ErrorBoundary from './ui/error_boundary';
import { ToastContainer } from './ui/toast';
import App from './app';
import { restoreLanguage } from './i18n/language';

import "@fontsource-variable/plus-jakarta-sans/index.css";
import './index.css';

// After a release, files of the version that is still open here are gone: load the new version, once.
window.addEventListener('vite:preloadError', () => {
  // Without internet a reload would lose the whole page; it says so itself (page_error.tsx).
  if (!navigator.onLine) return;
  const last = Number(sessionStorage.getItem('woodyard-reloaded') ?? 0);
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem('woodyard-reloaded', String(Date.now()));
  window.location.reload();
});

// Urdu words first, so the page never flashes in English.
await restoreLanguage();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastContainer />
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
