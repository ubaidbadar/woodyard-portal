import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './context/auth';
import ErrorBoundary from './components/shared/ErrorBoundary';
import { ToastContainer } from './components/shared/toast';

import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <ToastContainer />
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);
