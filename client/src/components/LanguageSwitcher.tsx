import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '../i18n';
import { LANG_META, LANGS } from '@arka/shared';
import { useLang } from '../lib/lang';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const lang = useLang();
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const rest = pathname.replace(/^\/(en|te|hi)(?=\/|$)/, '');
  return (
    <div className={`btn-group lang-switch ${className}`} role="group" aria-label={t('a11y.switchLanguage')}>
      {LANGS.map((l) => (
        <Link
          key={l}
          to={`/${l}${rest}${search}`}
          lang={LANG_META[l].htmlLang}
          hrefLang={l}
          className={`btn btn-outline-secondary min-tap d-inline-flex align-items-center ${l === lang ? 'active' : ''}`}
          aria-current={l === lang ? 'true' : undefined}
          onClick={() => {
            document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
          }}
        >
          {LANG_META[l].native}
        </Link>
      ))}
    </div>
  );
}
