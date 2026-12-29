import { useEffect, useRef, useState } from 'react';
import { bootstrap } from '../data/notes';
import { initSync } from '../data/sync';
import { BoardView } from './BoardView';
import { Toolbar } from './Toolbar';
import { Sidebar } from './Sidebar';
import { NoteHeader } from './NoteHeader';
import { NewNoteDialog } from './NewNoteDialog';
import { ExportDialog } from './ExportDialog';
import { PdfImportDialog } from './PdfImportDialog';
import { InlineEdit } from './InlineEdit';
import { SelectionBar } from './SelectionBar';
import { ContextMenu, Hints, Toast, TopicDatalist } from './Overlays';
import { SitePanel } from './SitePanel';
import { useUI } from './store';
import { goTab } from './nav';
import { TabBar } from './TabBar';
import { AdminOnly } from './Pages';
import { GamePlayer, GamesPage } from './GamesPage';
import { LessonPage } from './LessonPage';
import { SettingsPage } from './SettingsPage';
import { TidyPage } from './TidyPage';
import { autoMatchTopics } from '../data/tidy';

let booting: Promise<void> | null = null;

export function App() {
  const [ready, setReady] = useState(false);
  const noteId = useUI((s) => s.currentNoteId);
  const sidebarOpen = useUI((s) => s.sidebarOpen);
  const reload = useUI((s) => s.boardReload);
  const tab = useUI((s) => s.tab);
  const role = useUI((s) => s.user?.role);

  // otwarcie innej notatki (np. nowa notatka, tryb lekcji) przenosi do zakładki Notes
  const seenNote = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!ready) return;
    if (seenNote.current === undefined) {
      seenNote.current = noteId; // notatka otwarta przy starcie – bez zmiany zakładki
      return;
    }
    if (seenNote.current !== noteId) {
      seenNote.current = noteId;
      goTab('notes');
    }
  }, [noteId, ready]);

  useEffect(() => {
    (booting ??= bootstrap().then(autoMatchTopics).then(() => {
      void initSync();
    })).then(() => setReady(true));
  }, []);

  return (
    <div className="shell">
      <TabBar />
      <div className="app">
        {(tab === 'notes' || tab === 'tidy') && sidebarOpen && <Sidebar />}
        <main className="main">
          {tab === 'notes' ? (
            <>
              {ready && noteId && <BoardView key={noteId + ':' + reload} noteId={noteId} />}
              <div className="topbar">
                <NoteHeader />
                <Toolbar />
              </div>
              <Hints />
              <FrameNameEdit />
              <SelectionBar />
            </>
          ) : tab === 'materials' ? (
            role === 'teacher' ? <AdminOnly /> : <SitePanel />
          ) : tab === 'games' ? (
            <GamesPage />
          ) : tab === 'lesson' ? (
            <LessonPage />
          ) : tab === 'tidy' ? (
            <TidyPage />
          ) : (
            <SettingsPage />
          )}
        </main>
      </div>
      <NewNoteDialog />
      <ExportDialog />
      <PdfImportDialog />
      <ContextMenu />
      <Toast />
      <TopicDatalist />
      <GamePlayer />
    </div>
  );
}

/** Zmiana nazwy strony – pole w miejscu etykiety na tablicy. */
function FrameNameEdit() {
  const edit = useUI((s) => s.frameEdit);
  if (!edit) return null;
  return (
    <div className="frame-edit" style={{ left: edit.x, top: edit.y - 4 }}>
      <InlineEdit
        value={edit.value}
        placeholder="Page name"
        onDone={(v) => {
          useUI.setState({ frameEdit: null });
          if (v !== null) useUI.getState().api?.renameFrame(edit.id, v);
        }}
      />
    </div>
  );
}
