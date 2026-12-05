import { useTranslation } from '../i18n';
import type { PackDTO } from '@arka/shared';
import { useSite } from '../app/site';
import { formatPrice } from '../lib/format';
import { useLang } from '../lib/lang';

export function PackPrices({ packs, compact = false }: { packs: PackDTO[]; compact?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const { site } = useSite();
  const currency = site?.settings.currency || 'INR';
  if (!packs.length) return null;
  if (compact) {
    const p = packs[0]!;
    return (
      <span className="d-inline-flex align-items-center gap-2 flex-wrap">
        <span className="pack-chip">{packs.map((k) => k.label).join(' · ')}</span>
        {p.price !== null && (
          <span className="price small">
            {formatPrice(p.price, currency, lang)}
            {p.mrp !== null && p.mrp > p.price && <span className="price-mrp">{formatPrice(p.mrp, currency, lang)}</span>}
          </span>
        )}
      </span>
    );
  }
  return (
    <ul className="list-unstyled d-flex flex-wrap gap-2 mb-0">
      {packs.map((k) => (
        <li key={k.id} className="border rounded-3 px-3 py-2 bg-white">
          <div className="fw-bold">{k.label}</div>
          {k.price !== null ? (
            <div className="price">
              {formatPrice(k.price, currency, lang)}
              {k.mrp !== null && k.mrp > k.price && (
                <span className="price-mrp" aria-label={t('common.mrp')}>
                  {formatPrice(k.mrp, currency, lang)}
                </span>
              )}
            </div>
          ) : (
            <div className="small text-secondary">{t('common.contactForPrice')}</div>
          )}
        </li>
      ))}
    </ul>
  );
}
