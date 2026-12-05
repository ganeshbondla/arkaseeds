import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from '../i18n';
import Offcanvas from 'react-bootstrap/Offcanvas';
import { useSite } from '../app/site';
import { lp, useLang } from '../lib/lang';
import { telHref, waLink } from '../lib/format';
import { Icon } from './Icon';
import { LogoMark } from './Logo';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Header() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site, openEnquiry } = useSite();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  const s = site?.settings;

  const links = [
    { to: lp(lang), label: t('nav.home'), end: true },
    { to: lp(lang, '/seeds'), label: t('nav.seeds') },
    { to: lp(lang, '/about'), label: t('nav.about') },
    { to: lp(lang, '/contact'), label: t('nav.contact') },
  ];

  return (
    <>
      <div className="topbar d-none d-md-block">
        <div className="container d-flex justify-content-between align-items-center py-1 gap-3">
          <span className="text-truncate">{s?.tagline}</span>
          <span className="d-flex gap-3 flex-shrink-0">
            {s?.phone && (
              <a href={telHref(s.phone)} className="d-inline-flex align-items-center gap-1">
                <Icon name="phone" size={14} /> {s.phone}
              </a>
            )}
            {s?.email && (
              <a href={`mailto:${s.email}`} className="d-inline-flex align-items-center gap-1">
                <Icon name="mail" size={14} /> {s.email}
              </a>
            )}
          </span>
        </div>
      </div>
      <header className="site-header">
        <nav className="navbar navbar-expand-lg py-2" aria-label="Main">
          <div className="container">
            <Link to={lp(lang)} className="navbar-brand me-auto" aria-label={s?.companyName || 'Arka Seeds'}>
              <LogoMark size={44} />
              <span className="brand-name">ARKA SEEDS</span>
            </Link>
            <ul className="navbar-nav d-none d-lg-flex flex-row gap-1 me-3">
              {links.map((l) => (
                <li className="nav-item" key={l.to}>
                  <NavLink to={l.to} end={l.end} className="nav-link">
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <LanguageSwitcher className="d-none d-lg-inline-flex me-2" />
            <button type="button" className="btn btn-primary d-none d-lg-inline-flex btn-icon" onClick={() => openEnquiry()}>
              <Icon name="send" size={18} /> {t('common.enquireNow')}
            </button>
            <button type="button" className="btn btn-outline-primary d-lg-none min-tap" aria-label={t('a11y.openMenu')} onClick={() => setOpen(true)}>
              <Icon name="menu" />
            </button>
          </div>
        </nav>
      </header>
      <Offcanvas show={open} onHide={() => setOpen(false)} placement="end" aria-labelledby="menu-title">
        <Offcanvas.Header closeButton closeLabel={t('nav.close')}>
          <Offcanvas.Title id="menu-title" className="d-flex align-items-center gap-2">
            <LogoMark size={36} /> <span className="brand-name fw-bold">ARKA SEEDS</span>
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="d-flex flex-column gap-3">
          <nav aria-label="Mobile">
            <ul className="list-unstyled d-grid gap-1 m-0">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className="d-block py-2 px-3 rounded fw-semibold text-decoration-none nav-mobile-link">
                    {l.label}
                  </NavLink>
                </li>
              ))}
              {site?.categories.map((c) => (
                <li key={c.slug}>
                  <NavLink to={lp(lang, `/seeds/${c.slug}`)} className="d-block py-2 px-3 ps-4 rounded text-decoration-none text-body">
                    {c.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <div className="small text-secondary mb-1">{t('common.language')}</div>
            <LanguageSwitcher />
          </div>
          <div className="d-grid gap-2 mt-auto">
            <button type="button" className="btn btn-primary btn-icon justify-content-center" onClick={() => { setOpen(false); openEnquiry(); }}>
              <Icon name="send" size={18} /> {t('common.enquireNow')}
            </button>
            {s?.phone && (
              <a className="btn btn-outline-primary btn-icon justify-content-center" href={telHref(s.phone)}>
                <Icon name="phone" size={18} /> {t('common.callNow')}
              </a>
            )}
            {s?.whatsapp && (
              <a className="btn btn-whatsapp btn-icon justify-content-center" href={waLink(s.whatsapp)} target="_blank" rel="noopener">
                <Icon name="whatsapp" size={18} /> {t('common.whatsapp')}
              </a>
            )}
          </div>
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
}
