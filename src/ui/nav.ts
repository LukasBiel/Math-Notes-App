/**
 * Zakładki aplikacji. Każda ma swój adres (/games, /lesson, /notes, /materials, /settings),
 * więc działa przycisk Wstecz i zakładka w przeglądarce. Adres "/" = Notes, jak dotąd.
 * Tryb lekcji trzyma temat i Year w adresie: /lesson?topic=…&level=…
 * Podstrona gry: /games/<slug>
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
  const s = useUI.getState();
  // klik w Games na podstronie gry wraca do katalogu
  if (tab === 'games' && s.tab === 'games' && s.gameSlug) return goGame(null);
  if (s.tab === tab) return;
  // zakładka Lesson wraca do ostatnio otwartej lekcji
  history.pushState(null, '', tab === 'lesson' ? lessonUrl(useUI.getState().lesson) : '/' + tab);
  useUI.setState(tab === 'games' ? { tab, gameSlug: null } : { tab });
}

/** Podstrona gry albo – dla null – katalog gier. */
export function goGame(slug: string | null) {
  const s = useUI.getState();
  if (s.tab === 'games' && s.gameSlug === slug) return;
  history.pushState(null, '', '/games' + (slug ? '/' + encodeURIComponent(slug) : ''));
  useUI.setState({ tab: 'games', gameSlug: slug });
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
  if (tab === 'lesson') useUI.setState({ tab, lesson: lessonFromUrl() });
  else if (tab === 'games') useUI.setState({ tab, gameSlug: decodeURIComponent(location.pathname.split('/')[2] ?? '') || null });
  else useUI.setState({ tab });
}

fromUrl();
window.addEventListener('popstate', fromUrl);
