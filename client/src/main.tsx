import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/playfair-display/latin-700.css';
import '@fontsource/playfair-display/latin-700-italic.css';
import '@fontsource-variable/noto-sans-telugu/wght.css';
import '@fontsource-variable/noto-sans-devanagari/wght.css';
import './styles/main.scss';
import './i18n';
import { router } from './app/router';

const root = document.getElementById('root')!;
// The server sends readable HTML for search engines; React replaces it with the app.
root.innerHTML = '';
createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
