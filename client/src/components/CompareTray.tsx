import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '../i18n';
import { useSite } from '../app/site';
import { lp, useLang } from '../lib/lang';
import { Icon } from './Icon';

export function CompareTray() {
  const { compare, clearCompare } = useSite();
  const lang = useLang();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  if (compare.length === 0 || pathname.endsWith('/compare')) return null;
  return (
    <div className="compare-tray" role="region" aria-label={t('nav.compare')}>
      <span className="small fw-semibold text-truncate">{t('common.compareNow', { count: compare.length })}</span>
      <Link to={`${lp(lang, '/compare')}?p=${compare.join(',')}`} className="btn btn-gold btn-sm rounded-pill btn-icon">
        <Icon name="compare" size={14} /> {t('nav.compare')}
      </Link>
      <button type="button" className="btn btn-sm btn-link text-white" onClick={clearCompare} aria-label={t('common.clear')}>
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}
