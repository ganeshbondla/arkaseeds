import { useTranslation } from '../../i18n';
import { useDocumentMeta } from '../../lib/meta';
import { NotFoundBlock } from '../../components/Common';

export default function NotFound() {
  const { t } = useTranslation();
  useDocumentMeta(t('common.notFound'));
  return <NotFoundBlock />;
}
