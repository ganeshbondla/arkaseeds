import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n';
import type { ImageDTO } from '@arka/shared';
import { useSite } from '../../app/site';
import { lp, useLang } from '../../lib/lang';
import { useDocumentMeta } from '../../lib/meta';
import { Img } from '../../components/Img';
import { Icon } from '../../components/Icon';
import { PageHeader } from '../../components/Common';

interface AboutData { title?: string; intro?: string; sections?: { title: string; text: string }[]; image?: ImageDTO | null }

export default function About() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site } = useSite();
  const d = (site?.content['about.page']?.data ?? {}) as AboutData;
  const why = (site?.content['home.why']?.data ?? {}) as { items?: { icon: string; title: string; text: string }[] };
  useDocumentMeta(site ? `${d.title || t('nav.about')} | ${site.settings.companyName}` : undefined, d.intro);

  return (
    <>
      <PageHeader title={d.title || t('nav.about')} crumbs={[{ label: t('nav.home'), to: lp(lang) }, { label: t('nav.about') }]} />
      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-6">
              <p className="lead">{d.intro}</p>
              {site?.settings.tagline && <p className="footer-tagline fs-4" style={{ color: 'var(--arka-green)' }}>{site.settings.tagline}</p>}
            </div>
            <div className="col-lg-6">
              <Img image={d.image} className="facility-img" sizes="(max-width: 992px) 100vw, 50vw" />
            </div>
          </div>
          <div className="row g-4 mt-2">
            {(d.sections ?? []).map((sec) => (
              <div className="col-md-6" key={sec.title}>
                <div className="feature-card">
                  <h2 className="h4">{sec.title}</h2>
                  <p className="whitespace-pre-line">{sec.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      {why.items && (
        <section className="section bg-cream">
          <div className="container">
            <div className="row g-3 g-lg-4">
              {why.items.map((it) => (
                <div className="col-sm-6 col-lg-3" key={it.title}>
                  <div className="feature-card">
                    <div className="icon-wrap"><Icon name={it.icon} size={26} /></div>
                    <h3>{it.title}</h3>
                    <p>{it.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-4">
              <Link to={lp(lang, '/seeds')} className="btn btn-primary btn-lg">{t('common.explore')}</Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
