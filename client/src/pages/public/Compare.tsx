import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import type { ProductCardDTO, ProductDetailDTO } from '@arka/shared';
import { useSite } from '../../app/site';
import { useApi } from '../../lib/api';
import { api, lp, useLang } from '../../lib/lang';
import { displayText } from '../../lib/format';
import { useDocumentMeta } from '../../lib/meta';
import { Img } from '../../components/Img';
import { Icon } from '../../components/Icon';
import { PageHeader } from '../../components/Common';

export default function Compare() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site, compare, toggleCompare, compareCategory, clearCompare, openEnquiry } = useSite();
  const [params, setParams] = useSearchParams();
  const [onlyDiff, setOnlyDiff] = useState(false);
  const fromUrl = (params.get('p') ?? '').split(',').filter(Boolean).slice(0, 3);
  const slugs = fromUrl.length ? fromUrl : compare;

  // keep URL and saved selection in sync
  useEffect(() => {
    if (slugs.join(',') !== (params.get('p') ?? '')) setParams(slugs.length ? { p: slugs.join(',') } : {}, { replace: true });
  }, [slugs.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data } = useApi<{ products: ProductDetailDTO[]; compareFields: { key: string; label: string }[] }>(
    slugs.length ? api(`/compare?slugs=${slugs.join(',')}`, lang) : null,
  );
  const { data: all } = useApi<{ items: ProductCardDTO[] }>(api('/products', lang));
  const products = slugs.length ? data?.products ?? [] : [];
  const cat = products[0]?.categorySlug ?? compareCategory;
  const candidates = (all?.items ?? []).filter((p) => (!cat || p.categorySlug === cat) && !slugs.includes(p.slug));

  const rows = useMemo(() => {
    const fields = data?.compareFields ?? [];
    return fields
      .map((f) => {
        const values = products.map((p) => p.specs.find((s) => s.key === f.key));
        const texts = values.map((v) => (v ? displayText(v.display) : '—'));
        return { ...f, values, diff: new Set(texts).size > 1 };
      })
      .filter((r) => r.values.some(Boolean));
  }, [data, products]);

  useDocumentMeta(site ? `${t('compare.title')} | ${site.settings.companyName}` : undefined, t('compare.subtitle'));

  const remove = (slug: string) => {
    const p = products.find((x) => x.slug === slug);
    if (compare.includes(slug) && p) toggleCompare(slug, p.categorySlug);
    const next = slugs.filter((s) => s !== slug);
    setParams(next.length ? { p: next.join(',') } : {}, { replace: true });
  };
  const add = (slug: string) => {
    const p = all?.items.find((x) => x.slug === slug);
    if (!p || slugs.length >= 3) return;
    if (!compare.includes(slug)) toggleCompare(slug, p.categorySlug);
    setParams({ p: [...slugs, slug].join(',') }, { replace: true });
  };

  return (
    <>
      <PageHeader title={t('compare.title')} subtitle={t('compare.subtitle')} crumbs={[{ label: t('nav.home'), to: lp(lang) }, { label: t('nav.compare') }]} />
      <section className="section pt-4">
        <div className="container">
          <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
            {slugs.length < 3 && (
              <select className="form-select w-auto mw-100" value="" onChange={(e) => add(e.target.value)} aria-label={t('compare.pick')}>
                <option value="">+ {t('compare.pick')}</option>
                {candidates.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name} {!cat ? `(${p.categoryName})` : ''}
                  </option>
                ))}
              </select>
            )}
            {products.length > 1 && (
              <div className="form-check form-switch ms-sm-2">
                <input className="form-check-input" type="checkbox" role="switch" id="onlydiff" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />
                <label className="form-check-label" htmlFor="onlydiff">{t('compare.onlyDifferences')}</label>
              </div>
            )}
            {slugs.length > 0 && (
              <button type="button" className="btn btn-link ms-auto" onClick={() => { clearCompare(); setParams({}, { replace: true }); }}>
                {t('common.clear')}
              </button>
            )}
          </div>
          {cat && <p className="small text-secondary">{t('compare.sameCategory')}</p>}

          {products.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              <Icon name="compare" size={40} className="mb-2" />
              <p>{t('compare.empty')}</p>
              <Link to={lp(lang, '/seeds')} className="btn btn-primary">{t('common.explore')}</Link>
            </div>
          ) : (
            <div className="table-responsive border rounded-4 bg-white">
              <table className="table compare-table mb-0">
                <thead>
                  <tr>
                    <th scope="col"><span className="visually-hidden">{t('common.specification')}</span></th>
                    {products.map((p) => (
                      <th scope="col" key={p.slug} className="text-center" style={{ minWidth: 200 }}>
                        <Img image={p.image} style={{ height: 140, width: 'auto' }} sizes="140px" />
                        <div className="mt-2">
                          <Link to={lp(lang, `/seeds/${p.categorySlug}/${p.slug}`)} className="fw-bold fs-5 text-decoration-none">{p.name}</Link>
                          {p.alias && p.alias !== p.name && <div className="small" style={{ color: p.accentColor }}>{p.alias}</div>}
                        </div>
                        <div className="d-flex gap-1 justify-content-center mt-2">
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => openEnquiry({ productIds: [p.id], productName: p.name })}>{t('common.enquire')}</button>
                          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => remove(p.slug)} aria-label={`${t('compare.remove')} ${p.name}`}>
                            <Icon name="x" size={14} />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">{t('common.packSize')}</th>
                    {products.map((p) => <td key={p.slug}>{p.packs.map((k) => k.label).join(', ')}</td>)}
                  </tr>
                  {rows
                    .filter((r) => !onlyDiff || r.diff)
                    .map((r) => (
                      <tr key={r.key} className={r.diff && products.length > 1 ? 'diff' : ''}>
                        <th scope="row">{r.label}</th>
                        {r.values.map((v, i) => (
                          <td key={products[i]!.slug}>
                            {v ? Array.isArray(v.display) ? <ul className="mb-0 ps-3">{v.display.map((d) => <li key={d}>{d}</li>)}</ul> : v.display : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
