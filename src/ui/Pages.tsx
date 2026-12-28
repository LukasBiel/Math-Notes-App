/** Zakładki, które jeszcze nie mają treści, i proste ustawienia. */
import { useT, type TKey } from '../i18n';

function Soon({ title, text, icon }: { title: TKey; text: TKey; icon: string }) {
  const t = useT();
  return (
    <div className="page">
      <div className="page-soon">
        <div className="page-soon-icon">{icon}</div>
        <h2>{t(title)}</h2>
        <p>{t(text)}</p>
      </div>
    </div>
  );
}

export const GamesPage = () => <Soon icon="🎲" title="games.soon.title" text="games.soon.text" />;

export const LessonPage = () => <Soon icon="🎯" title="lesson.soon.title" text="lesson.soon.text" />;

export function AdminOnly() {
  const t = useT();
  return (
    <div className="page">
      <p className="page-soon">{t('admin.only')}</p>
    </div>
  );
}
