import './zod-config';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted: the app makes no third-party font requests.
import '@fontsource-variable/cairo/wght.css';
import '@dev-dga/css';
import './styles/app.css';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
