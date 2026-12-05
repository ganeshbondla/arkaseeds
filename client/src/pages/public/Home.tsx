import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import type { ImageDTO, ProductCardDTO } from '@arka/shared';
import { useSite } from '../../app/site';
import { useApi } from '../../lib/api';
import { api, lp, useLang } from '../../lib/lang';
import { telHref, waLink } from '../../lib/format';
import { useDocumentMeta } from '../../lib/meta';
import { Img } from '../../components/Img';
import { Icon } from '../../components/Icon';
import { ProductCard, ProductCardSkeleton } from '../../components/ProductCard';
import { SectionHeading } from '../../components/Common';

interface Hero { eyebrow?: string; title?: string; subtitle?: string; ctaPrimary?: string; ctaSecondary?: string; image?: ImageDTO | null }
interface Why { title?: string; items?: { icon: string; title: string; text: string }[] }
interface Feature { title?: string; text?: string; image?: ImageDTO | null }

export default function Home() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site, openEnquiry } = useSite();
  const { data: featured } = useApi<{ items: ProductCardDTO[] }>(api('/products?featured=1', lang));
  const c = site?.content ?? {};
  const hero = (c['home.hero']?.data ?? {}) as Hero;
  const why = (c['home.why']?.data ?? {}) as Why;
  const facility = (c['home.facility']?.data ?? {}) as Feature;
  const cta = (c['home.cta']?.data ?? {}) as Feature;
  const s = site?.settings;
  const totalVarieties = site?.categories.reduce((n, x) => n + x.productCount, 0) ?? 0;

  useDocumentMeta(site ? `${s?.companyName} – ${hero.title ?? ''}` : undefined, hero.subtitle);

  return (
    <>
      <section className="hero">
        {hero.image && <Img image={hero.image} className="hero-bg" alt="" sizes="100vw" priority />}
        <div className="container hero-inner">
          <div className="row">
            <div className="col-lg-8 col-xl-7">
              {hero.eyebrow && <div className="eyebrow mb-2">{hero.eyebrow}</div>}
              <h1 className="mb-3">{hero.title || s?.companyName}</h1>
              {s?.tagline && <p className="tagline fs-5 mb-3">{s.tagline}</p>}
              {hero.subtitle && <p className="lead mb-4">{hero.subtitle}</p>}
              <div className="d-flex flex-wrap gap-2">
                <Link to={lp(lang, '/seeds')} className="btn btn-gold btn-lg btn-icon">
                  {hero.ctaPrimary || t('common.explore')} <Icon name="arrowRight" size={18} />
                </Link>
                {s?.phone && (
                  <a href={telHref(s.phone)} className="btn btn-outline-light btn-lg btn-icon">
                    <Icon name="phone" size={18} /> {hero.ctaSecondary || t('common.callNow')}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="stat-strip row g-0">
          <div className="col-4 stat">
            <div className="stat-value">{totalVarieties || '–'}</div>
            <div className="stat-label">{t('home.statVarieties')}</div>
          </div>
          <div className="col-4 stat border-start">
            <div className="stat-value">{site?.categories.length || '–'}</div>
            <div className="stat-label">{t('home.statCrops')}</div>
          </div>
          <div className="col-4 stat border-start">
            <div className="stat-value fs-5 pt-1">{t('home.statSeasons')}</div>
            <div className="stat-label">{t('home.statSeasonsLabel')}</div>
          </div>
        </div>
      </div>

      <section className="section" aria-labelledby="cats-title">
        <div className="container">
          <div id="cats-title">
            <SectionHeading title={t('home.categoriesTitle')} subtitle={t('home.categoriesSubtitle')} />
          </div>
          <div className="row g-3 g-lg-4">
            {site?.categories.map((cat) => (
              <div className="col-6 col-lg" key={cat.slug}>
                <Link to={lp(lang, `/seeds/${cat.slug}`)} className="cat-tile">
                  <Img image={cat.image} alt="" sizes="(max-width: 992px) 50vw, 20vw" />
                  <div className="cat-body">
                    <h3 className="cat-name">{cat.name}</h3>
                    <div className="cat-count">{t('common.varieties', { count: cat.productCount })}</div>
                  </div>
                </Link>
              </div>
            ))}
            {!site && [0, 1, 2, 3].map((i) => <div key={i} className="col-6 col-lg-3"><div className="skeleton" style={{ aspectRatio: '4/3' }} /></div>)}
          </div>
        </div>
      </section>

      <section className="section bg-cream" aria-labelledby="featured-title">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-2">
            <div id="featured-title">
              <SectionHeading title={t('home.featuredTitle')} subtitle={t('home.featuredSubtitle')} />
            </div>
            <Link to={lp(lang, '/seeds')} className="btn btn-outline-primary mb-4 btn-icon">
              {t('common.viewAll')} <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div className="row g-3 g-lg-4">
            {(featured?.items ?? []).slice(0, 8).map((p) => (
              <div className="col-sm-6 col-lg-4 col-xl-3" key={p.id}>
                <ProductCard p={p} />
              </div>
            ))}
            {!featured && [0, 1, 2, 3].map((i) => <div key={i} className="col-sm-6 col-lg-4 col-xl-3"><ProductCardSkeleton /></div>)}
          </div>
        </div>
      </section>

      {why.items && why.items.length > 0 && (
        <section className="section" aria-labelledby="why-title">
          <div className="container">
            <div id="why-title">
              <SectionHeading title={why.title || ''} center />
            </div>
            <div className="row g-3 g-lg-4">
              {why.items.map((it) => (
                <div className="col-sm-6 col-lg-3" key={it.title}>
                  <div className="feature-card">
                    <div className="icon-wrap">
                      <Icon name={it.icon} size={26} />
                    </div>
                    <h3>{it.title}</h3>
                    <p>{it.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {facility.title && (
        <section className="section bg-cream pt-0 pt-lg-5" aria-labelledby="facility-title">
          <div className="container">
            <div className="row g-4 align-items-center">
              <div className="col-lg-6">
                <Img image={facility.image} className="facility-img" sizes="(max-width: 992px) 100vw, 50vw" />
              </div>
              <div className="col-lg-6">
                <h2 id="facility-title" className="section-title">{facility.title}</h2>
                <div className="leaf-divider" />
                <p className="fs-5 text-secondary">{facility.text}</p>
                <Link to={lp(lang, '/about')} className="btn btn-outline-primary btn-icon">
                  {t('nav.about')} <Icon name="arrowRight" size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="cta-panel">
            <div className="row g-3 align-items-center position-relative">
              <div className="col-lg-7">
                <h2 className="h1">{cta.title}</h2>
                <p className="mb-0 fs-5 opacity-75">{cta.text}</p>
              </div>
              <div className="col-lg-5 d-flex flex-wrap gap-2 justify-content-lg-end">
                {s?.whatsapp && (
                  <a href={waLink(s.whatsapp)} target="_blank" rel="noopener" className="btn btn-whatsapp btn-lg btn-icon">
                    <Icon name="whatsapp" /> {t('common.whatsapp')}
                  </a>
                )}
                <button type="button" className="btn btn-gold btn-lg btn-icon" onClick={() => openEnquiry()}>
                  <Icon name="send" /> {t('common.enquireNow')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
