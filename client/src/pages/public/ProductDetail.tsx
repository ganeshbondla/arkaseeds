import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import type { ProductDetailDTO } from '@arka/shared';
import { useSite } from '../../app/site';
import { useApi } from '../../lib/api';
import { api, lp, useLang } from '../../lib/lang';
import { telHref, waLink } from '../../lib/format';
import { useDocumentMeta } from '../../lib/meta';
import { Img } from '../../components/Img';
import { Icon } from '../../components/Icon';
import { SpecTable } from '../../components/SpecTable';
import { PackPrices } from '../../components/PackPrices';
import { ProductCard } from '../../components/ProductCard';
import { Breadcrumbs, ErrorState, NotFoundBlock, SectionHeading } from '../../components/Common';

export default function ProductDetail() {
  const lang = useLang();
  const { t } = useTranslation();
  const { category, slug } = useParams();
  const { site, openEnquiry, compare, toggleCompare } = useSite();
  const { data: p, error, loading, retry } = useApi<ProductDetailDTO>(api(`/products/${slug}`, lang));
  const [imgIdx, setImgIdx] = useState(0);
  useEffect(() => {
    setImgIdx(0);
  }, [slug]);

  useDocumentMeta(p && site ? `${p.name}${p.alias && p.alias !== p.name ? ` (${p.alias})` : ''} – ${p.categoryName} | ${site.settings.companyName}` : undefined, p?.tagline);

  if (error?.status === 404 || (p && p.categorySlug !== category)) return <NotFoundBlock />;
  if (error) return <ErrorState onRetry={retry} />;
  if (loading || !p) {
    return (
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-5"><div className="skeleton" style={{ aspectRatio: '1/1' }} /></div>
          <div className="col-lg-7"><div className="skeleton mb-3" style={{ height: 48, width: '60%' }} /><div className="skeleton" style={{ height: 300 }} /></div>
        </div>
      </div>
    );
  }

  const s = site?.settings;
  const image = p.images[imgIdx] ?? p.image;
  const inCompare = compare.includes(p.slug);
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const waText = t('product.whatsappAbout', { name: `${p.name}${p.alias && p.alias !== p.name ? ` (${p.alias})` : ''}` });

  return (
    <>
      <section className="pd-hero py-4 py-lg-5" style={{ ['--accent' as string]: p.accentColor }}>
        <div className="container">
          <Breadcrumbs
            items={[
              { label: t('nav.home'), to: lp(lang) },
              { label: t('nav.seeds'), to: lp(lang, '/seeds') },
              { label: p.categoryName, to: lp(lang, `/seeds/${p.categorySlug}`) },
              { label: p.name },
            ]}
          />
          <div className="row g-4 g-lg-5 align-items-start">
            <div className="col-lg-5">
              <div className="pd-gallery">
                <Img image={image} className="pd-main" sizes="(max-width: 992px) 90vw, 40vw" priority />
                {p.images.length > 1 && (
                  <div className="pd-thumbs">
                    {p.images.map((im, i) => (
                      <button key={im.id} type="button" className={i === imgIdx ? 'active' : ''} onClick={() => setImgIdx(i)} aria-label={`${p.name} ${i + 1}`}>
                        <Img image={im} sizes="64px" alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="col-lg-7">
              <span className="pd-side-label">{p.sideLabel}</span>
              <h1 className="pd-title">{p.name}</h1>
              {p.alias && p.alias !== p.name && <div className="pd-alias">{p.alias}</div>}
              {p.tagline && <p className="fs-5 text-secondary mt-2 mb-3">{p.tagline}</p>}
              {p.badges.length > 0 && (
                <ul className="list-unstyled d-flex flex-wrap gap-2 mb-4">
                  {p.badges.map((b) => (
                    <li key={b.key} className="badge-pill">
                      <Icon name={b.icon} size={16} /> {b.label}
                    </li>
                  ))}
                </ul>
              )}
              {p.shortDescription && <p className="mb-4">{p.shortDescription}</p>}

              <h2 className="h6 text-uppercase text-secondary mb-2">{t('product.packsAvailable')}</h2>
              <div className="mb-4">
                <PackPrices packs={p.packs} />
              </div>

              <div className="d-flex flex-wrap gap-2 mb-2">
                <button type="button" className="btn btn-primary btn-lg btn-icon" onClick={() => openEnquiry({ productIds: [p.id], productName: p.name })}>
                  <Icon name="send" /> {t('common.enquireNow')}
                </button>
                {s?.whatsapp && (
                  <a className="btn btn-whatsapp btn-lg btn-icon" href={waLink(s.whatsapp, waText)} target="_blank" rel="noopener">
                    <Icon name="whatsapp" /> {t('common.whatsapp')}
                  </a>
                )}
                {s?.phone && (
                  <a className="btn btn-outline-primary btn-lg btn-icon" href={telHref(s.phone)}>
                    <Icon name="phone" /> {t('common.call')}
                  </a>
                )}
              </div>
              <div className="d-flex flex-wrap gap-3 small">
                <button type="button" className="btn btn-link px-0 btn-icon" aria-pressed={inCompare} onClick={() => toggleCompare(p.slug, p.categorySlug)}>
                  <Icon name={inCompare ? 'check' : 'compare'} size={16} /> {inCompare ? t('common.inCompare') : t('common.addToCompare')}
                </button>
                <a className="btn btn-link px-0 btn-icon" href={`https://wa.me/?text=${encodeURIComponent(`${p.name} – ${shareUrl}`)}`} target="_blank" rel="noopener">
                  <Icon name="share" size={16} /> {t('common.shareWhatsApp')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section pt-4" aria-labelledby="spec-title">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-8">
              <h2 id="spec-title" className="section-title">{t('common.specification')}</h2>
              <div className="leaf-divider" />
              <SpecTable specs={p.specs} caption={`${p.name} – ${t('common.specification')}`} />
              {p.description && <div className="mt-4 whitespace-pre-line">{p.description}</div>}
            </div>
            <div className="col-lg-4">
              <div className="cta-panel position-sticky" style={{ top: 'calc(var(--header-h) + 1rem)' }}>
                <h2 className="h4 position-relative">{t('product.enquireAbout', { name: p.name })}</h2>
                <p className="opacity-75 position-relative">{s?.secondaryTagline}</p>
                <div className="d-grid gap-2 position-relative">
                  <button type="button" className="btn btn-gold btn-icon justify-content-center" onClick={() => openEnquiry({ productIds: [p.id], productName: p.name })}>
                    <Icon name="send" /> {t('common.enquireNow')}
                  </button>
                  {s?.whatsapp && (
                    <a className="btn btn-whatsapp btn-icon justify-content-center" href={waLink(s.whatsapp, waText)} target="_blank" rel="noopener">
                      <Icon name="whatsapp" /> {t('common.whatsapp')}
                    </a>
                  )}
                  {s?.phone && (
                    <a className="btn btn-outline-light btn-icon justify-content-center" href={telHref(s.phone)}>
                      <Icon name="phone" /> {s.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {p.related.length > 0 && (
        <section className="section bg-cream" aria-labelledby="related-title">
          <div className="container">
            <div id="related-title">
              <SectionHeading title={t('product.otherVarieties')} />
            </div>
            <div className="row g-3 g-lg-4">
              {p.related.map((r) => (
                <div className="col-sm-6 col-lg-3" key={r.id}>
                  <ProductCard p={r} />
                </div>
              ))}
            </div>
            <div className="text-center mt-4">
              <Link to={lp(lang, `/seeds/${p.categorySlug}`)} className="btn btn-outline-primary">
                {t('product.back', { name: p.categoryName })}
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
