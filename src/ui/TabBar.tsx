import { APP_NAME } from '../config';
import { useT, type TKey } from '../i18n';
import { goTab, type Tab } from './nav';
import { useUI } from './store';

/** Cienki pasek zakładek na górze aplikacji. */
export function TabBar() {
  const tab = useUI((s) => s.tab);
  const isAdmin = useUI((s) => s.user?.role === 'admin');
  const t = useT();
  const tabs: { id: Tab; key: TKey; title?: TKey }[] = [
    { id: 'games', key: 'tab.games' },
    { id: 'lesson', key: 'tab.lesson' },
    { id: 'notes', key: 'tab.notes' },
    ...(isAdmin ? [{ id: 'materials' as Tab, key: 'tab.materials' as TKey, title: 'tab.materials.title' as TKey }] : []),
  ];
  return (
    <nav className="tabbar">
      <span className="tabbar-brand">{APP_NAME}</span>
      {tabs.map((x) => (
        <button
          key={x.id}
          className={'tabbar-tab' + (tab === x.id ? ' on' : '')}
          title={x.title ? t(x.title) : undefined}
          onClick={() => goTab(x.id)}
        >
          {t(x.key)}
        </button>
      ))}
      <span className="spacer" />
      <button
        className={'tabbar-tab tabbar-gear' + (tab === 'settings' ? ' on' : '')}
        title={t('tab.settings')}
        aria-label={t('tab.settings')}
        onClick={() => goTab('settings')}
      >
        ⚙
      </button>
    </nav>
  );
}
