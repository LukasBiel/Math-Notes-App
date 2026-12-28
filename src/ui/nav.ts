/**
 * Zakładki aplikacji. Każda ma swój adres (/games, /lesson, /notes, /materials, /settings),
 * więc działa przycisk Wstecz i zakładka w przeglądarce. Adres "/" = Notes, jak dotąd.
 */
import { useUI } from './store';

export type Tab = 'games' | 'lesson' | 'notes' | 'materials' | 'settings';

const TABS: Tab[] = ['games', 'lesson', 'notes', 'materials', 'settings'];

export function tabFromPath(path = location.pathname): Tab {
  const first = path.split('/')[1] as Tab;
  return TABS.includes(first) ? first : 'notes';
}

export function goTab(tab: Tab) {
  if (useUI.getState().tab === tab) return;
  history.pushState(null, '', '/' + tab);
  useUI.setState({ tab });
}

useUI.setState({ tab: tabFromPath() });
window.addEventListener('popstate', () => useUI.setState({ tab: tabFromPath() }));
