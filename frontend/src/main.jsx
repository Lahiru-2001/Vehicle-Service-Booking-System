
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';

import App from './App.jsx';
import './index.css';
import './App.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Check frontend/index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />

    <Toaster
      position="top-right"
      reverseOrder={false}
      toastOptions={{
        duration: 3500,

        style: {
          background: '#102338',
          color: '#ffffff',
          borderRadius: '10px',
          fontSize: '13px',
          padding: '14px 18px',
        },

        success: {
          iconTheme: {
            primary: '#16a34a',
            secondary: '#ffffff',
          },
        },

        error: {
          iconTheme: {
            primary: '#ef4444',
            secondary: '#ffffff',
          },
        },
      }}
    />
  </StrictMode>,
);
