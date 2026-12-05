import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PublicLayout } from './PublicLayout';
import Home from '../pages/public/Home';
import Seeds from '../pages/public/Seeds';
import ProductDetail from '../pages/public/ProductDetail';
import Compare from '../pages/public/Compare';
import About from '../pages/public/About';
import Contact from '../pages/public/Contact';
import NotFound from '../pages/public/NotFound';

const AdminApp = lazy(() => import('../admin/AdminApp'));

function preferredLang() {
  const c = document.cookie.match(/(?:^|;\s*)lang=(en|te|hi)/)?.[1];
  if (c) return c;
  const n = (navigator.language || 'en').slice(0, 2);
  return ['te', 'hi'].includes(n) ? n : 'en';
}

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to={`/${preferredLang()}`} replace /> },
  {
    path: '/admin/*',
    element: (
      <Suspense fallback={<div className="d-flex vh-100 align-items-center justify-content-center"><div className="spinner-border text-success" role="status" /></div>}>
        <AdminApp />
      </Suspense>
    ),
  },
  {
    path: '/:lang',
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'seeds', element: <Seeds /> },
      { path: 'seeds/:category', element: <Seeds /> },
      { path: 'seeds/:category/:slug', element: <ProductDetail /> },
      { path: 'compare', element: <Compare /> },
      { path: 'about', element: <About /> },
      { path: 'contact', element: <Contact /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
