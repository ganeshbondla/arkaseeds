import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../app/site';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Loads Google Analytics only when an ID is set in admin Settings. */
export function Analytics() {
  const { site } = useSite();
  const id = site?.settings.gaId;
  const { pathname } = useLocation();

  useEffect(() => {
    if (!id || window.gtag) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: false });
  }, [id]);

  useEffect(() => {
    if (id && window.gtag) window.gtag('event', 'page_view', { page_path: pathname });
  }, [id, pathname]);

  return null;
}
