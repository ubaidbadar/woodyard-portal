import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/auth';
import ErrorBoundary from './components/shared/ErrorBoundary';
import { ToastContainer } from './components/shared/toast';
import AuthListener from './listeners/auth';
import App from './App';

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
        <AuthProvider>
          <AuthListener />
          <ToastContainer />
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
