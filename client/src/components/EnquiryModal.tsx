import Modal from 'react-bootstrap/Modal';
import { useTranslation } from '../i18n';
import { useSite } from '../app/site';
import { EnquiryForm } from './EnquiryForm';

export function EnquiryModal() {
  const { enquiry, closeEnquiry } = useSite();
  const { t } = useTranslation();
  return (
    <Modal show={!!enquiry} onHide={closeEnquiry} centered size="lg" fullscreen="sm-down" aria-labelledby="enquiry-title">
      <Modal.Header closeButton closeLabel={t('form.close')}>
        <Modal.Title id="enquiry-title" as="h2" className="h4 mb-0">
          {enquiry?.productName ? t('product.enquireAbout', { name: enquiry.productName }) : t('form.title')}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>{enquiry && <EnquiryForm initialProductIds={enquiry.productIds} compact />}</Modal.Body>
    </Modal>
  );
}
