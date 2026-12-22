import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import ErrorBoundary from './ui/error_boundary';
import { ToastContainer } from './ui/toast';
import App from './app';
import { restoreLanguage } from './i18n/language';

import "@fontsource-variable/plus-jakarta-sans/index.css";
import './index.css';

restoreLanguage();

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
