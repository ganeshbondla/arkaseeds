import { Link } from 'react-router-dom';
import { useTranslation } from '../i18n';
import { useSite } from '../app/site';
import { lp, useLang } from '../lib/lang';
import { telHref, waLink } from '../lib/format';
import { Icon } from './Icon';
import { LogoMark } from './Logo';
import { Credit } from './Credit';

export function Footer() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site } = useSite();
  const s = site?.settings;
  const footerText = (site?.content.footer?.data as { text?: string } | undefined)?.text;
  const social = Object.entries(s?.social ?? {}).filter(([, v]) => v);
  return (
    <footer className="site-footer has-mobile-actions pt-5">
      <div className="container">
        <div className="row g-4 pb-4">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="bg-white rounded-3 p-1 d-inline-flex">
                <LogoMark size={44} />
              </span>
              <span className="fs-4 fw-bold text-white" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
                ARKA SEEDS
              </span>
            </div>
            <p className="footer-tagline mb-2">{s?.tagline}</p>
            {footerText && <p className="mb-0">{footerText}</p>}
          </div>
          <div className="col-6 col-lg-2">
            <h2 className="mb-3">{t('footer.quickLinks')}</h2>
            <ul className="list-unstyled d-grid gap-2">
              <li><Link to={lp(lang)}>{t('nav.home')}</Link></li>
              <li><Link to={lp(lang, '/seeds')}>{t('nav.seeds')}</Link></li>
              <li><Link to={lp(lang, '/compare')}>{t('nav.compare')}</Link></li>
              <li><Link to={lp(lang, '/about')}>{t('nav.about')}</Link></li>
              <li><Link to={lp(lang, '/contact')}>{t('nav.contact')}</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h2 className="mb-3">{t('footer.ourSeeds')}</h2>
            <ul className="list-unstyled d-grid gap-2">
              {site?.categories.map((c) => (
                <li key={c.slug}>
                  <Link to={lp(lang, `/seeds/${c.slug}`)}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-lg-4">
            <h2 className="mb-3">{t('footer.contactUs')}</h2>
            <ul className="list-unstyled d-grid gap-3">
              {s?.address && (
                <li className="d-flex gap-2">
                  <Icon name="pin" className="flex-shrink-0 mt-1" />
                  <address className="mb-0">{s.address}</address>
                </li>
              )}
              {s?.phone && (
                <li className="d-flex gap-2 align-items-center">
                  <Icon name="phone" /> <a href={telHref(s.phone)}>{s.phone}</a>
                </li>
              )}
              {s?.whatsapp && (
                <li className="d-flex gap-2 align-items-center">
                  <Icon name="whatsapp" /> <a href={waLink(s.whatsapp)} target="_blank" rel="noopener">{t('common.whatsapp')}</a>
                </li>
              )}
              {s?.email && (
                <li className="d-flex gap-2 align-items-center">
                  <Icon name="mail" /> <a href={`mailto:${s.email}`}>{s.email}</a>
                </li>
              )}
            </ul>
            {social.length > 0 && (
              <div className="d-flex gap-3 mt-2">
                {social.map(([k, v]) => (
                  <a key={k} href={v} target="_blank" rel="noopener" className="text-capitalize">
                    {k}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="footer-bottom py-3 d-flex flex-column flex-md-row flex-wrap justify-content-between gap-2">
          <span>© {new Date().getFullYear()} {s?.companyName || 'Arka Seeds'}. {t('footer.rights')}</span>
          <span>{s?.secondaryTagline}</span>
          <Credit credit={site?.credit} className="w-100 text-md-center small opacity-75" />
        </div>
      </div>
    </footer>
  );
}
