import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Offcanvas from 'react-bootstrap/Offcanvas';
import { Icon } from '../components/Icon';
import { LogoMark } from '../components/Logo';
import { adminApi, setUnauthorizedHandler, useCredit } from './api';
import { Credit } from '../components/Credit';
import { Loading, ToastProvider } from './ui';
import type { AdminUser } from './types';
import Login from './pages/Login';
import './admin.scss';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Products = lazy(() => import('./pages/Products'));
const ProductEdit = lazy(() => import('./pages/ProductEdit'));
const Categories = lazy(() => import('./pages/Categories'));
const CategoryEdit = lazy(() => import('./pages/CategoryEdit'));
const Badges = lazy(() => import('./pages/Badges'));
const MediaLibrary = lazy(() => import('./pages/MediaLibrary'));
const Enquiries = lazy(() => import('./pages/Enquiries'));
const EnquiryDetail = lazy(() => import('./pages/EnquiryDetail'));
const Content = lazy(() => import('./pages/Content'));
const Settings = lazy(() => import('./pages/Settings'));
const Admins = lazy(() => import('./pages/Admins'));
const Redirects = lazy(() => import('./pages/Redirects'));
const Audit = lazy(() => import('./pages/Audit'));
const Account = lazy(() => import('./pages/Account'));

interface AuthState {
  admin: AdminUser;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}
const AuthCtx = createContext<AuthState | null>(null);
export const useAuth = () => useContext(AuthCtx)!;

const NAV: { to: string; label: string; icon: string; end?: boolean; superOnly?: boolean; group?: string }[] = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/enquiries', label: 'Enquiries', icon: 'inbox' },
  { to: '/admin/products', label: 'Products', icon: 'box', group: 'Catalogue' },
  { to: '/admin/categories', label: 'Categories & fields', icon: 'layers' },
  { to: '/admin/badges', label: 'Badges', icon: 'star' },
  { to: '/admin/media', label: 'Images', icon: 'image' },
  { to: '/admin/content', label: 'Page content', icon: 'file', group: 'Website' },
  { to: '/admin/settings', label: 'Settings', icon: 'settings' },
  { to: '/admin/redirects', label: 'Redirects', icon: 'link' },
  { to: '/admin/admins', label: 'Admin users', icon: 'users', superOnly: true, group: 'Access' },
  { to: '/admin/audit', label: 'Activity log', icon: 'history' },
];

function SideNav({ admin, onNavigate }: { admin: AdminUser; onNavigate?: () => void }) {
  return (
    <nav className="adm-nav" aria-label="Admin">
      {NAV.filter((n) => !n.superOnly || admin.role === 'SUPER_ADMIN').map((n) => (
        <div key={n.to}>
          {n.group && <div className="adm-nav-group">{n.group}</div>}
          <NavLink to={n.to} end={n.end} onClick={onNavigate} className={({ isActive }) => `adm-nav-link ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} size={18} />
            {n.label}
          </NavLink>
        </div>
      ))}
    </nav>
  );
}

function Shell({ auth }: { auth: AuthState }) {
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const credit = useCredit();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const brand = (
    <a href="/" className="adm-brand" target="_blank" rel="noopener">
      <LogoMark size={30} />
      <span>
        Arka Seeds <small>Admin</small>
      </span>
    </a>
  );
  return (
    <AuthCtx.Provider value={auth}>
      <div className="adm">
        <aside className="adm-side d-none d-lg-flex">
          {brand}
          <SideNav admin={auth.admin} />
          <Credit credit={credit} className="adm-credit" />
        </aside>
        <Offcanvas show={menu} onHide={() => setMenu(false)} className="adm-offcanvas">
          <Offcanvas.Header closeButton>{brand}</Offcanvas.Header>
          <Offcanvas.Body>
            <SideNav admin={auth.admin} onNavigate={() => setMenu(false)} />
            <Credit credit={credit} className="adm-credit" />
          </Offcanvas.Body>
        </Offcanvas>
        <div className="adm-main">
          <header className="adm-top">
            <button type="button" className="btn btn-light d-lg-none" onClick={() => setMenu(true)} aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <div className="ms-auto d-flex align-items-center gap-2">
              <a className="btn btn-sm btn-light" href="/" target="_blank" rel="noopener">
                <Icon name="external" size={16} /> <span className="d-none d-sm-inline">View website</span>
              </a>
              <NavLink to="/admin/account" className="btn btn-sm btn-light">
                <Icon name="users" size={16} /> <span className="d-none d-sm-inline">{auth.admin.name}</span>
              </NavLink>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={auth.logout}>
                <Icon name="logout" size={16} /> <span className="d-none d-sm-inline">Log out</span>
              </button>
            </div>
          </header>
          <main className="adm-content">
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route path="products/new" element={<ProductEdit />} />
                <Route path="products/:id" element={<ProductEdit />} />
                <Route path="categories" element={<Categories />} />
                <Route path="categories/new" element={<CategoryEdit />} />
                <Route path="categories/:id" element={<CategoryEdit />} />
                <Route path="badges" element={<Badges />} />
                <Route path="media" element={<MediaLibrary />} />
                <Route path="enquiries" element={<Enquiries />} />
                <Route path="enquiries/:id" element={<EnquiryDetail />} />
                <Route path="content" element={<Content />} />
                <Route path="settings" element={<Settings />} />
                <Route path="admins" element={auth.admin.role === 'SUPER_ADMIN' ? <Admins /> : <Navigate to="/admin" replace />} />
                <Route path="redirects" element={<Redirects />} />
                <Route path="audit" element={<Audit />} />
                <Route path="account" element={<Account />} />
                <Route path="login" element={<Navigate to="/admin" replace />} />
                <Route path="*" element={<p className="text-muted">Page not found.</p>} />
              </Routes>
            </Suspense>
          </main>
          {credit && (
            <footer className="adm-footer">
              <span>© {new Date().getFullYear()} Arka Seeds</span>
              <Credit credit={credit} />
            </footer>
          )}
        </div>
      </div>
    </AuthCtx.Provider>
  );
}

export default function AdminApp() {
  const [admin, setAdmin] = useState<AdminUser | null | undefined>(undefined);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const r = await adminApi.get<{ admin: AdminUser }>('/auth/me');
      setAdmin(r.admin);
    } catch {
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin – Arka Seeds';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    document.documentElement.lang = 'en';
    void refresh();
    setUnauthorizedHandler(() => setAdmin(null));
    return () => {
      robots.remove();
      setUnauthorizedHandler(null);
    };
  }, [refresh]);

  const logout = useCallback(async () => {
    await adminApi.post('/auth/logout').catch(() => undefined);
    setAdmin(null);
    navigate('/admin/login');
  }, [navigate]);

  return (
    <ToastProvider>
      {admin === undefined ? (
        <div className="vh-100 d-flex align-items-center justify-content-center">
          <Loading />
        </div>
      ) : admin === null ? (
        <Login onLogin={setAdmin} />
      ) : (
        <Shell auth={{ admin, logout, refresh }} />
      )}
    </ToastProvider>
  );
}
