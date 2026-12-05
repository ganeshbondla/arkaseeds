import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import type { CategoryDetail, ProductCardDTO } from '@arka/shared';
import { useSite } from '../../app/site';
import { useApi } from '../../lib/api';
import { api, lp, useLang } from '../../lib/lang';
import { useDocumentMeta } from '../../lib/meta';
import { ProductCard, ProductCardSkeleton } from '../../components/ProductCard';
import { ErrorState, NotFoundBlock, PageHeader } from '../../components/Common';
import { Icon } from '../../components/Icon';

export default function Seeds() {
  const lang = useLang();
  const { t } = useTranslation();
  const { category } = useParams();
  const { site } = useSite();
  const [params, setParams] = useSearchParams();

  const all = useApi<{ items: ProductCardDTO[] }>(category ? null : api('/products', lang));
  const cat = useApi<{ category: CategoryDetail; products: ProductCardDTO[] }>(category ? api(`/categories/${category}`, lang) : null);
  const loading = category ? cat.loading : all.loading;
  const error = category ? cat.error : all.error;
  const products = (category ? cat.data?.products : all.data?.items) ?? [];
  const detail = cat.data?.category;

  const q = params.get('q') ?? '';
  const durMax = Number(params.get('dur')) || 0;
  const active: Record<string, string[]> = {};
  for (const [k, v] of params.entries()) if (k.startsWith('f.')) active[k.slice(2)] = v.split(',').filter(Boolean);

  const durationOptions = useMemo(() => {
    const vals = [...new Set(products.map((p) => p.durationMax).filter((n): n is number => !!n))].sort((a, b) => a - b);
    return vals.length > 1 ? vals : [];
  }, [products]);

  const filtered = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      if (durMax && (p.durationMin ?? Infinity) > durMax) return false;
      for (const [k, vals] of Object.entries(active)) if (vals.length && !vals.some((v) => p.filterValues[k]?.includes(v))) return false;
      if (!words.length) return true;
      const hay = [p.name, p.alias, p.tagline, p.categoryName, ...p.keyFacts.map((f) => (Array.isArray(f.display) ? f.display.join(' ') : f.display))].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [products, q, durMax, JSON.stringify(active)]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const toggleFilter = (key: string, value: string) => {
    const cur = active[key] ?? [];
    const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
    update(`f.${key}`, next.length ? next.join(',') : null);
  };
  const hasFilters = !!q || !!durMax || Object.values(active).some((v) => v.length);

  const title = detail ? detail.name : t('common.allSeeds');
  useDocumentMeta(site ? `${title} | ${site.settings.companyName}` : undefined, detail?.description);

  if (category && cat.error?.status === 404) return <NotFoundBlock />;

  return (
    <>
      <PageHeader
        title={title}
        subtitle={detail?.description}
        crumbs={[
          { label: t('nav.home'), to: lp(lang) },
          ...(category ? [{ label: t('nav.seeds'), to: lp(lang, '/seeds') }, { label: title }] : [{ label: t('nav.seeds') }]),
        ]}
      />
      <section className="section pt-4">
        <div className="container">
          <div className="filter-chips chip-scroll mb-3" role="navigation" aria-label={t('nav.seeds')}>
            <Link to={lp(lang, '/seeds')} className={`chip ${!category ? 'active' : ''}`} aria-current={!category ? 'page' : undefined}>
              {t('common.allCategories')}
            </Link>
            {site?.categories.map((c) => (
              <Link key={c.slug} to={lp(lang, `/seeds/${c.slug}`)} className={`chip ${category === c.slug ? 'active' : ''}`} aria-current={category === c.slug ? 'page' : undefined}>
                {c.name} <span className="count">{c.productCount}</span>
              </Link>
            ))}
          </div>

          <div className="row g-3 align-items-center mb-3">
            <div className="col-lg-5">
              <div className="search-wrap">
                <Icon name="search" size={18} />
                <label htmlFor="seed-search" className="visually-hidden">{t('common.search')}</label>
                <input
                  id="seed-search"
                  type="search"
                  className="form-control search-input"
                  placeholder={t('common.searchPlaceholder')}
                  value={q}
                  onChange={(e) => update('q', e.target.value || null)}
                />
              </div>
            </div>
            {durationOptions.length > 0 && (
              <div className="col-sm-6 col-lg-3">
                <label htmlFor="dur" className="visually-hidden">{t('common.duration')}</label>
                <select id="dur" className="form-select" value={durMax || ''} onChange={(e) => update('dur', e.target.value || null)}>
                  <option value="">{`${t('common.duration')}: ${t('common.anyDuration')}`}</option>
                  {durationOptions.map((d) => (
                    <option key={d} value={d}>{t('common.upToDays', { count: d })}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="col text-lg-end small text-secondary" aria-live="polite">
              {!loading && t('common.varieties', { count: filtered.length })}
            </div>
          </div>

          {detail?.filters.map((f) => (
            <div key={f.key} className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="small fw-semibold text-secondary me-1">{f.label}:</span>
              {f.options.map((o) => (
                <button key={o.value} type="button" className="chip py-1" aria-pressed={(active[f.key] ?? []).includes(o.value)} onClick={() => toggleFilter(f.key, o.value)}>
                  {o.label} <span className="count">{o.count}</span>
                </button>
              ))}
            </div>
          ))}
          {hasFilters && (
            <button type="button" className="btn btn-link px-0 mb-2" onClick={() => setParams({}, { replace: true })}>
              {t('common.clearFilters')}
            </button>
          )}

          {error && !loading ? (
            <ErrorState onRetry={category ? cat.retry : all.retry} />
          ) : (
            <div className="row g-3 g-lg-4 mt-1">
              {loading && products.length === 0
                ? [0, 1, 2, 3, 4, 5].map((i) => (
                    <div className="col-sm-6 col-lg-4 col-xl-3" key={i}>
                      <ProductCardSkeleton />
                    </div>
                  ))
                : filtered.map((p) => (
                    <div className="col-sm-6 col-lg-4 col-xl-3" key={p.id}>
                      <ProductCard p={p} headingLevel={2} />
                    </div>
                  ))}
              {!loading && filtered.length === 0 && (
                <div className="col-12 text-center py-5 text-secondary">
                  <p>{t('common.noResults')}</p>
                  <button type="button" className="btn btn-outline-primary" onClick={() => setParams({}, { replace: true })}>
                    {t('common.clearFilters')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
