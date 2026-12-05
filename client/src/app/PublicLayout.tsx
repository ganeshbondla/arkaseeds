import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from '../i18n';
import { isLang, LANG_META } from '@arka/shared';
import { SiteProvider } from './site';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { MobileActions } from '../components/MobileActions';
import { EnquiryModal } from '../components/EnquiryModal';
import { CompareTray } from '../components/CompareTray';
import { Analytics } from '../components/Analytics';

export function PublicLayout() {
  const { lang } = useParams();
  const { i18n, t } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    if (isLang(lang)) {
      if (i18n.language !== lang) void i18n.changeLanguage(lang);
      document.documentElement.lang = LANG_META[lang].htmlLang;
    }
  }, [lang, i18n]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!isLang(lang)) return <Navigate to="/en" replace />;

  return (
    <SiteProvider>
      <a href="#main" className="skip-link">
        {t('a11y.skip')}
      </a>
      <Header />
      <main id="main" className="has-mobile-actions" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <MobileActions />
      <CompareTray />
      <EnquiryModal />
      <Analytics />
    </SiteProvider>
  );
}
