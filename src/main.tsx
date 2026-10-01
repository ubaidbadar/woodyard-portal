import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthListener } from './auth';
import ErrorBoundary from './ui/error_boundary';
import { ToastContainer } from './ui/toast';
import App from './app';

import '@fontsource/inter';
import '@fontsource/playfair-display';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthListener />
        <ToastContainer />
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
