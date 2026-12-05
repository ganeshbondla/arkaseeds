import { Link } from 'react-router-dom';
import { useTranslation } from '../i18n';
import type { ProductCardDTO } from '@arka/shared';
import { useSite } from '../app/site';
import { lp, useLang } from '../lib/lang';
import { displayText } from '../lib/format';
import { Img } from './Img';
import { Icon } from './Icon';
import { PackPrices } from './PackPrices';

export function ProductCard({ p, headingLevel = 3 }: { p: ProductCardDTO; headingLevel?: 2 | 3 }) {
  const lang = useLang();
  const { t } = useTranslation();
  const { compare, toggleCompare } = useSite();
  const H = `h${headingLevel}` as 'h2' | 'h3';
  const inCompare = compare.includes(p.slug);
  return (
    <article className="product-card" style={{ ['--accent' as string]: p.accentColor }}>
      <div className="pc-media">
        <Img image={p.image} sizes="(max-width: 576px) 80vw, (max-width: 992px) 40vw, 300px" />
        <span className="pc-side">{p.sideLabel}</span>
        {p.isFeatured && (
          <span className="pc-featured badge rounded-pill text-bg-warning d-inline-flex align-items-center gap-1">
            <Icon name="star" size={12} /> {t('common.featured')}
          </span>
        )}
      </div>
      <div className="pc-body">
        <H className="pc-name">
          <Link to={lp(lang, `/seeds/${p.categorySlug}/${p.slug}`)}>{p.name}</Link>
        </H>
        {p.alias && p.alias !== p.name && <div className="pc-alias">{p.alias}</div>}
        {p.keyFacts.length > 0 && (
          <ul className="pc-facts">
            {p.keyFacts.map((f) => (
              <li key={f.key}>
                <span className="k">{f.label}</span>
                <span className="v">{displayText(f.display)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="pc-foot">
          <PackPrices packs={p.packs} compact />
          <button
            type="button"
            className={`btn btn-sm ${inCompare ? 'btn-primary' : 'btn-outline-primary'} btn-icon`}
            aria-pressed={inCompare}
            onClick={() => toggleCompare(p.slug, p.categorySlug)}
          >
            <Icon name={inCompare ? 'check' : 'compare'} size={14} /> {inCompare ? t('common.inCompare') : t('common.addToCompare')}
          </button>
        </div>
      </div>
      <div className="pc-accent" />
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="pc-media skeleton" style={{ borderRadius: 0 }} />
      <div className="pc-body">
        <div className="skeleton mb-2" style={{ height: 24, width: '60%' }} />
        <div className="skeleton mb-2" style={{ height: 14 }} />
        <div className="skeleton" style={{ height: 14, width: '80%' }} />
      </div>
    </div>
  );
}
