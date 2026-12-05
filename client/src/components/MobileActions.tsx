import { useTranslation } from '../i18n';
import { useSite } from '../app/site';
import { telHref, waLink } from '../lib/format';
import { Icon } from './Icon';

/** Sticky Call / WhatsApp / Enquire bar on phones, floating WhatsApp button on larger screens. */
export function MobileActions() {
  const { t } = useTranslation();
  const { site, openEnquiry } = useSite();
  const s = site?.settings;
  if (!s) return null;
  return (
    <>
      <nav className="mobile-actions d-md-none" aria-label={t('common.enquire')}>
        <a href={telHref(s.phone)}>
          <Icon name="phone" /> {t('common.call')}
        </a>
        <a href={waLink(s.whatsapp)} target="_blank" rel="noopener" className="wa">
          <Icon name="whatsapp" /> {t('common.whatsapp')}
        </a>
        <button type="button" className="enq" onClick={() => openEnquiry()}>
          <Icon name="send" /> {t('common.enquire')}
        </button>
      </nav>
      <a href={waLink(s.whatsapp)} target="_blank" rel="noopener" className="wa-float d-none d-md-grid" aria-label={t('common.whatsapp')}>
        <Icon name="whatsapp" size={30} />
      </a>
    </>
  );
}
