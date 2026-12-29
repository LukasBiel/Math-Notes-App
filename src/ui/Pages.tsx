/** Proste strony pomocnicze. */
import { useT } from '../i18n';

export function AdminOnly() {
  const t = useT();
  return (
    <div className="page">
      <p className="page-soon">{t('admin.only')}</p>
    </div>
  );
}
