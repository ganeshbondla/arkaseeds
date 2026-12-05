import { Link } from 'react-router-dom';
import { useTranslation } from '../i18n';
import type { ReactNode } from 'react';
import { lp, useLang } from '../lib/lang';
import { Icon } from './Icon';

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('common.breadcrumb')}>
      <ol className="breadcrumb">
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`} className={`breadcrumb-item ${!it.to ? 'active' : ''}`} aria-current={!it.to ? 'page' : undefined}>
            {it.to ? <Link to={it.to}>{it.label}</Link> : it.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, subtitle, crumbs, children }: { title: string; subtitle?: string; crumbs?: { label: string; to?: string }[]; children?: ReactNode }) {
  return (
    <section className="page-header">
      <div className="container">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <h1>{title}</h1>
        {subtitle && <p className="lead text-secondary mb-0 mt-2">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="text-center py-5" role="alert">
      <Icon name="alert" size={36} className="text-warning mb-2" />
      <p>{t('common.error')}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline-primary" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}

export function NotFoundBlock() {
  const lang = useLang();
  const { t } = useTranslation();
  return (
    <div className="container py-5 text-center">
      <p className="display-1 fw-bold text-gold mb-0">404</p>
      <h1 className="h2">{t('common.notFound')}</h1>
      <p className="text-secondary">{t('common.notFoundText')}</p>
      <div className="d-flex gap-2 justify-content-center flex-wrap">
        <Link to={lp(lang)} className="btn btn-primary">
          {t('common.goHome')}
        </Link>
        <Link to={lp(lang, '/seeds')} className="btn btn-outline-primary">
          {t('common.allSeeds')}
        </Link>
      </div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, center = false }: { eyebrow?: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <div className={`mb-4 ${center ? 'text-center' : ''}`}>
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h2 className="section-title">{title}</h2>
      <div className="leaf-divider" />
      {subtitle && <p className={`section-sub ${center ? 'mx-auto' : ''}`}>{subtitle}</p>}
    </div>
  );
}
