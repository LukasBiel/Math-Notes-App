/**
 * Zakładki aplikacji. Każda ma swój adres (/games, /lesson, /notes, /materials, /settings),
 * więc działa przycisk Wstecz i zakładka w przeglądarce. Adres "/" = Notes, jak dotąd.
 * Tryb lekcji trzyma temat i Year w adresie: /lesson?topic=…&level=…
 */
import { useUI, type LessonKey } from './store';

/** tidy = lista „To tidy up” (otwierana z panelu bocznego Notes, bez własnej zakładki) */
export type Tab = 'games' | 'lesson' | 'notes' | 'materials' | 'settings' | 'tidy';

const TABS: Tab[] = ['games', 'lesson', 'notes', 'materials', 'settings', 'tidy'];

export function tabFromPath(path = location.pathname): Tab {
  const first = path.split('/')[1] as Tab;
  return TABS.includes(first) ? first : 'notes';
}

function lessonFromUrl(): LessonKey | null {
  if (tabFromPath() !== 'lesson') return null;
  const p = new URLSearchParams(location.search);
  const topicId = p.get('topic');
  const levelId = p.get('level');
  return topicId && levelId ? { topicId, levelId } : null;
}

const lessonUrl = (k: LessonKey | null) =>
  '/lesson' + (k ? '?' + new URLSearchParams({ topic: k.topicId, level: k.levelId }).toString() : '');

export function goTab(tab: Tab) {
  if (useUI.getState().tab === tab) return;
  // zakładka Lesson wraca do ostatnio otwartej lekcji
  history.pushState(null, '', tab === 'lesson' ? lessonUrl(useUI.getState().lesson) : '/' + tab);
  useUI.setState({ tab });
}

/** Otwiera lekcję (temat + Year) albo – dla null – ekran wyboru. */
export function goLesson(k: LessonKey | null) {
  const s = useUI.getState();
  const same = s.tab === 'lesson' && s.lesson?.topicId === k?.topicId && s.lesson?.levelId === k?.levelId;
  if (!same) history.pushState(null, '', lessonUrl(k));
  const recent = k
    ? [k, ...s.recentLessons.filter((r) => r.topicId !== k.topicId || r.levelId !== k.levelId)].slice(0, 6)
    : s.recentLessons;
  useUI.setState({ tab: 'lesson', lesson: k, recentLessons: recent });
}

function fromUrl() {
  const tab = tabFromPath();
  useUI.setState(tab === 'lesson' ? { tab, lesson: lessonFromUrl() } : { tab });
}

fromUrl();
window.addEventListener('popstate', fromUrl);
