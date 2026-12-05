import { useTranslation } from '../../i18n';
import { useSite } from '../../app/site';
import { lp, useLang } from '../../lib/lang';
import { telHref, waLink } from '../../lib/format';
import { useDocumentMeta } from '../../lib/meta';
import { Icon } from '../../components/Icon';
import { PageHeader } from '../../components/Common';
import { EnquiryForm } from '../../components/EnquiryForm';

export default function Contact() {
  const lang = useLang();
  const { t } = useTranslation();
  const { site } = useSite();
  const s = site?.settings;
  useDocumentMeta(site ? `${t('contact.title')} | ${s?.companyName}` : undefined, t('contact.subtitle'));

  return (
    <>
      <PageHeader title={t('contact.title')} subtitle={t('contact.subtitle')} crumbs={[{ label: t('nav.home'), to: lp(lang) }, { label: t('nav.contact') }]} />
      <section className="section">
        <div className="container">
          <div className="row g-4 g-lg-5">
            <div className="col-lg-5 d-grid gap-3 align-content-start">
              {s?.address && (
                <div className="contact-card">
                  <div className="icon-wrap"><Icon name="pin" /></div>
                  <div>
                    <h2 className="h6 mb-1">{t('contact.address')}</h2>
                    <address className="mb-1">{s.address}</address>
                    {s.mapUrl && <a href={s.mapUrl} target="_blank" rel="noopener" className="small">{t('contact.getDirections')} →</a>}
                  </div>
                </div>
              )}
              {s?.phone && (
                <div className="contact-card">
                  <div className="icon-wrap"><Icon name="phone" /></div>
                  <div>
                    <h2 className="h6 mb-1">{t('contact.phone')}</h2>
                    <a href={telHref(s.phone)} className="fs-5 fw-semibold text-decoration-none">{s.phone}</a>
                  </div>
                </div>
              )}
              {s?.whatsapp && (
                <div className="contact-card">
                  <div className="icon-wrap" style={{ color: '#128c4a' }}><Icon name="whatsapp" /></div>
                  <div>
                    <h2 className="h6 mb-1">{t('common.whatsapp')}</h2>
                    <a href={waLink(s.whatsapp)} target="_blank" rel="noopener" className="fs-5 fw-semibold text-decoration-none">{s.whatsapp}</a>
                  </div>
                </div>
              )}
              {s?.email && (
                <div className="contact-card">
                  <div className="icon-wrap"><Icon name="mail" /></div>
                  <div>
                    <h2 className="h6 mb-1">{t('contact.email')}</h2>
                    <a href={`mailto:${s.email}`} className="fw-semibold text-decoration-none text-break">{s.email}</a>
                  </div>
                </div>
              )}
              {s?.mapEmbedUrl && (
                <iframe className="map-embed" src={s.mapEmbedUrl} title={t('contact.mapTitle')} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              )}
            </div>
            <div className="col-lg-7">
              <div className="bg-white border rounded-4 p-3 p-md-4 shadow-sm">
                <h2 className="h3">{t('form.title')}</h2>
                <div className="leaf-divider" />
                <EnquiryForm />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
