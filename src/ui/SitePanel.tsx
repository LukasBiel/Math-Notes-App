import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { relDate, sortClasses } from '../data/notes';
import {
  addLink, addSection, copyItem, deleteItem, deleteSection, isVideoUrl, linkInfo, loadSite, setClassSlug, siteUrl, updateItem, updateSection, uploadFile,
  type SiteData, type SiteItem, type SiteKind,
} from '../data/site';
import { gameTitle, type Game } from '../data/games';
import { InlineEdit } from './InlineEdit';
import { useGameCatalog } from './GamesPage';
import { goTab } from './nav';
import { useUI } from './store';

const KIND_LABEL: Record<SiteKind, string> = { note: 'Notes', file: 'Worksheet', video: 'Video', game: 'Game', link: 'Link' };
const KIND_ICON: Record<SiteKind, string> = { note: '📘', file: '📄', video: '🎬', game: '🎮', link: '🔗' };
const OTHER = '__other';

const toast = (text: string) => useUI.setState({ toast: { id: Date.now(), text } });
const close = () => goTab('notes');

/** Panel strony klasy: co widzą uczniowie, dodawanie linków i plików, działy, kolejność. */
export function SitePanel() {
  const user = useUI((s) => s.user);
  const lastClassId = useUI((s) => s.lastClassId);
  const classes = sortClasses(useLiveQuery(() => db.classes.toArray(), []) ?? []);
  const [classId, setClassId] = useState<string | null>(lastClassId);
  const [data, setData] = useState<SiteData | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(0);
  const [sectionId, setSectionId] = useState<string>(OTHER);
  const [dragOver, setDragOver] = useState(false);

  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const cid = cls?.id ?? null;

  const refresh = useCallback(async () => {
    try {
      setData(await loadSite());
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (user) void refresh();
  }, [user, refresh]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as HTMLElement).closest('input, select')) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sections = (data?.sections ?? []).filter((s) => s.classId === cid).sort((a, b) => a.position - b.position);
  const items = (data?.items ?? []).filter((i) => i.classId === cid).sort((a, b) => b.position - a.position);
  const slug = data?.classes.find((c) => c.id === cid)?.slug ?? null;
  const target = sections.some((s) => s.id === sectionId) ? sectionId : OTHER;
  const targetId = target === OTHER ? null : target;

  /** Akcja z odświeżeniem i komunikatem o błędzie. */
  const run = async (fn: () => Promise<unknown>) => {
    setBusy((b) => b + 1);
    try {
      await fn();
      await refresh();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy((b) => b - 1);
    }
  };

  const addUrl = (url: string, kind: SiteKind | 'auto') =>
    run(async () => {
      if (!cid) return;
      const u = /^https?:\/\//i.test(url) ? url : 'https://' + url;
      const info = await linkInfo(u);
      const k: SiteKind = kind !== 'auto' ? kind : isVideoUrl(u) ? 'video' : info.kind;
      await addLink({ classId: cid, sectionId: targetId, kind: k, title: info.title || u.replace(/^https?:\/\/(www\.)?/, ''), url: u });
    });

  /** gra online z katalogu: link do niej (adres /play/…, działa bez logowania) */
  const addGame = (g: Game) =>
    run(async () => {
      if (!cid || !g.playUrl) return;
      await addLink({ classId: cid, sectionId: targetId, kind: 'game', title: gameTitle(g, useUI.getState().lang), url: location.origin + g.playUrl });
      toast(`Added ${gameTitle(g, useUI.getState().lang)}`);
    });

  const addFiles = (files: File[]) =>
    run(async () => {
      if (!cid) return;
      // jeden zły plik nie zatrzymuje reszty
      const failed: string[] = [];
      let lastError = '';
      for (const f of files) {
        try {
          await uploadFile(f, cid, targetId);
        } catch (e) {
          failed.push(f.name);
          lastError = (e as Error).message;
        }
      }
      const ok = files.length - failed.length;
      if (!failed.length) toast(`Added ${ok} file${ok > 1 ? 's' : ''}`);
      else toast(`${ok ? `Added ${ok}, skipped` : 'Skipped'} ${failed.join(', ')} – ${lastError}`);
    });

  // Ctrl+V gdziekolwiek w panelu: link albo pliki
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) {
        e.preventDefault();
        void addFiles(files);
        return;
      }
      const t = e.clipboardData?.getData('text/plain').trim() ?? '';
      if (/^https?:\/\/\S+$/i.test(t)) {
        e.preventDefault();
        void addUrl(t, 'auto');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  // ---------- przeciąganie: kolejność i przenoszenie między działami ----------
  const dragId = useRef<string | null>(null);

  /** Upuszczenie nad `before` (albo na koniec działu) – pozycja między sąsiadami. */
  const dropItem = (sec: string | null, before: SiteItem | null) => {
    const id = dragId.current;
    dragId.current = null;
    if (!id || id === before?.id) return;
    const list = items.filter((i) => (i.sectionId ?? null) === sec && i.id !== id);
    let pos: number;
    if (before) {
      const idx = list.findIndex((i) => i.id === before.id);
      const above = list[idx - 1];
      pos = above ? (above.position + before.position) / 2 : before.position + 1;
    } else {
      pos = list.length ? list[list.length - 1].position - 1 : (items.find((i) => i.id === id)?.position ?? 0);
    }
    void run(() => updateItem(id, { sectionId: sec, position: pos }));
  };

  if (!user) {
    return (
      <div className="site-panel">
        <PanelHeader slug={null} busy={false} />
        <div className="site-body">
          <p className="muted">
            The class site lives on the server, so you need to be signed in. Use <b>Sign in</b> at the bottom of the sidebar.
          </p>
        </div>
      </div>
    );
  }

  const groups: { id: string | null; name: string; items: SiteItem[] }[] = [
    ...sections.map((s) => ({ id: s.id as string | null, name: s.name, items: items.filter((i) => i.sectionId === s.id) })),
    { id: null, name: 'Other', items: items.filter((i) => !i.sectionId || !sections.some((s) => s.id === i.sectionId)) },
  ];

  return (
    <div
      className={'site-panel' + (dragOver ? ' drag-files' : '')}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        setDragOver(false);
        const files = [...e.dataTransfer.files];
        if (files.length) {
          e.preventDefault();
          void addFiles(files);
        }
      }}
    >
      <PanelHeader slug={slug} busy={busy > 0} onSlug={cid ? (s) => run(() => setClassSlug(cid, s)) : undefined} />

      {classes.length === 0 ? (
        <div className="site-body">
          <p className="muted">Add a class in the sidebar first – each class gets its own page.</p>
        </div>
      ) : (
        <>
          <div className="site-classes">
            {classes.map((c) => (
              <button
                key={c.id}
                className={'site-class' + (c.id === cid ? ' on' : '')}
                style={{ '--c': c.color } as React.CSSProperties}
                onClick={() => {
                  setClassId(c.id);
                  setSectionId(OTHER);
                }}
              >
                {c.name}
                <span>{(data?.items ?? []).filter((i) => i.classId === c.id).length || ''}</span>
              </button>
            ))}
          </div>

          <div className="site-body">
            {error && <p className="error">{error}</p>}
            <AddBar
              sections={sections}
              target={target}
              onTarget={setSectionId}
              onNewSection={(name) => cid && run(async () => setSectionId((await addSection(cid, name)).id))}
              onUrl={addUrl}
              onFiles={addFiles}
              onGame={addGame}
              usedUrls={items.map((i) => urlPath(i.url))}
            />

            {groups.map((g) =>
              g.id === null && !g.items.length ? null : (
                <section
                  key={g.id ?? OTHER}
                  className="site-sec"
                  onDragOver={(e) => dragId.current && e.preventDefault()}
                  onDrop={(e) => {
                    if (!dragId.current) return;
                    e.preventDefault();
                    e.stopPropagation();
                    dropItem(g.id, null);
                  }}
                >
                  <SectionHeader
                    name={g.name}
                    count={g.items.length}
                    editable={g.id !== null}
                    onRename={(name) => g.id && run(() => updateSection(g.id!, { name }))}
                    onMove={(dir) => {
                      const i = sections.findIndex((s) => s.id === g.id);
                      const j = i + dir;
                      if (i < 0 || j < 0 || j >= sections.length) return;
                      const a = sections[i], b = sections[j];
                      void run(async () => {
                        await updateSection(a.id, { position: b.position });
                        await updateSection(b.id, { position: a.position });
                      });
                    }}
                    onDelete={() => {
                      if (!g.id) return;
                      if (g.items.length && !confirm(`Delete section “${g.name}”? Its ${g.items.length} item(s) move to Other.`)) return;
                      void run(() => deleteSection(g.id!));
                    }}
                  />
                  {g.items.length === 0 && <div className="site-empty">Empty – drag items here, or pick this section above and add.</div>}
                  {g.items.map((it) => (
                    <ItemRow
                      key={it.id}
                      item={it}
                      sections={sections}
                      onDragStart={() => (dragId.current = it.id)}
                      onDropBefore={() => dropItem(g.id, it)}
                      onChange={(patch) => run(() => updateItem(it.id, patch))}
                      copyTargets={classes.filter((k) => k.id !== cid)}
                      onCopy={(k) => run(async () => { await copyItem(it.id, k.id); toast(`Copied to ${k.name}`); })}
                      onDelete={() => {
                        if (!confirm(`Remove “${it.title}” from the class site?`)) return;
                        void run(() => deleteItem(it.id));
                      }}
                    />
                  ))}
                </section>
              ),
            )}
            {items.length === 0 && data && (
              <p className="muted site-hint">
                Nothing on the {cls?.name} page yet. Paste a link, drop a worksheet here, or export a note with <b>Publish to class site</b> ticked.
              </p>
            )}
          </div>
        </>
      )}
      {dragOver && <div className="site-drop">Drop files to add them to {cls?.name}</div>}
    </div>
  );
}

function PanelHeader({ slug, busy, onSlug }: { slug: string | null; busy: boolean; onSlug?: (slug: string) => void }) {
  const url = siteUrl(slug);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const save = () => {
    setEditing(false);
    if (draft.trim() && draft.trim() !== slug) onSlug?.(draft.trim());
  };
  return (
    <div className="site-head">
      <button className="icon-btn" title="Back to notes (Esc)" onClick={close}>
        ←
      </button>
      <h2>Class site</h2>
      {busy && <span className="site-busy">Saving…</span>}
      <span className="spacer" />
      {editing ? (
        <span className="site-link">
          {siteUrl().replace(/^https?:\/\//, '')}/
          <input
            className="site-slug-input"
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save();
              if (e.key === 'Escape') {
                e.stopPropagation();
                setEditing(false);
              }
            }}
          />
        </span>
      ) : (
        <a className="site-link" href={url} target="_blank" rel="noopener">
          {url.replace(/^https?:\/\//, '')} ↗
        </a>
      )}
      {slug && onSlug && !editing && (
        <button
          className="link-btn"
          title="Change the end of the link. Students with the old link will need the new one."
          onClick={() => {
            setDraft(slug);
            setEditing(true);
          }}
        >
          Edit link
        </button>
      )}
      <button
        className="link-btn"
        onClick={() => {
          void navigator.clipboard.writeText(url);
          toast('Link copied – paste it for your students');
        }}
      >
        Copy link
      </button>
    </div>
  );
}

function AddBar(p: {
  sections: { id: string; name: string }[];
  target: string;
  onTarget: (id: string) => void;
  onNewSection: (name: string) => void;
  onUrl: (url: string, kind: SiteKind | 'auto') => Promise<void>;
  onFiles: (files: File[]) => void;
  onGame: (g: Game) => void;
  /** adresy już dodane do tej klasy – gra z listy dostaje ✓ */
  usedUrls: string[];
}) {
  const lang = useUI((s) => s.lang);
  const online = useGameCatalog().games.filter((g) => g.playUrl);
  const [url, setUrl] = useState('');
  const [kind, setKind] = useState<SiteKind | 'auto'>('auto');
  const [newSec, setNewSec] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const submit = () => {
    const u = url.trim();
    if (!u) return;
    setUrl('');
    void p.onUrl(u, kind);
  };
  return (
    <div className="site-add">
      <div className="site-add-row">
        <input
          className="site-url"
          placeholder="Paste a link – YouTube, a game, any website – and press Enter"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <select value={kind} onChange={(e) => setKind(e.target.value as SiteKind | 'auto')} title="What is it?">
          <option value="auto">Auto</option>
          <option value="video">🎬 Video</option>
          <option value="game">🎮 Game</option>
          <option value="link">🔗 Link</option>
        </select>
        <button className="primary" disabled={!url.trim()} onClick={submit}>
          Add
        </button>
      </div>
      <div className="site-add-row">
        <span className="muted-s">to section</span>
        {newSec ? (
          <InlineEdit
            className="site-sec-edit"
            value=""
            placeholder="New section name, e.g. Fractions"
            onDone={(v) => {
              setNewSec(false);
              if (v?.trim()) p.onNewSection(v.trim());
            }}
          />
        ) : (
          <select
            value={p.target}
            onChange={(e) => (e.target.value === '__new' ? setNewSec(true) : p.onTarget(e.target.value))}
          >
            {p.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
            <option value={OTHER}>Other</option>
            <option value="__new">＋ New section…</option>
          </select>
        )}
        <span className="spacer" />
        {online.length > 0 && (
          <select
            className="site-game-pick"
            value=""
            title="Add an online game from the Games tab"
            onChange={(e) => {
              const g = online.find((x) => x.id === e.target.value);
              if (g) p.onGame(g);
            }}
          >
            <option value="">🎮 Add an online game…</option>
            {online.map((g) => (
              <option key={g.id} value={g.id}>
                {p.usedUrls.includes(g.playUrl ?? '') ? '✓ ' : ''}
                {gameTitle(g, lang)}
              </option>
            ))}
          </select>
        )}
        <button className="link-btn" onClick={() => fileRef.current?.click()}>
          📄 Upload files…
        </button>
        <span className="muted-s">or drop them anywhere here</span>
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const fs = [...(e.target.files ?? [])];
            e.target.value = '';
            if (fs.length) p.onFiles(fs);
          }}
        />
      </div>
    </div>
  );
}

function SectionHeader(p: {
  name: string;
  count: number;
  editable: boolean;
  onRename: (name: string) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [edit, setEdit] = useState(false);
  return (
    <div className="site-sec-head">
      {edit ? (
        <InlineEdit
          className="site-sec-edit"
          value={p.name}
          onDone={(v) => {
            setEdit(false);
            if (v?.trim() && v.trim() !== p.name) p.onRename(v.trim());
          }}
        />
      ) : (
        <h3 onClick={() => p.editable && setEdit(true)} title={p.editable ? 'Click to rename' : undefined}>
          {p.name} <span>{p.count}</span>
        </h3>
      )}
      {p.editable && (
        <span className="site-sec-actions">
          <button className="icon-btn" title="Move section up" onClick={() => p.onMove(-1)}>↑</button>
          <button className="icon-btn" title="Move section down" onClick={() => p.onMove(1)}>↓</button>
          <button className="icon-btn" title="Delete section (items stay, they move to Other)" onClick={p.onDelete}>×</button>
        </span>
      )}
    </div>
  );
}

function ItemRow(p: {
  item: SiteItem;
  sections: { id: string; name: string }[];
  onDragStart: () => void;
  onDropBefore: () => void;
  onChange: (patch: Partial<SiteItem>) => void;
  onDelete: () => void;
  copyTargets: { id: string; name: string }[];
  onCopy: (cls: { id: string; name: string }) => void;
}) {
  const it = p.item;
  const [edit, setEdit] = useState(false);
  const [over, setOver] = useState(false);
  const href = it.fileId ? `/site/f/${it.fileId}/${encodeURIComponent(it.fileName ?? 'file')}` : (it.url ?? '#');
  const meta = it.noteId ? 'from notebook' : it.fileName ?? (it.url ?? '').replace(/^https?:\/\/(www\.)?/, '').slice(0, 50);
  return (
    <div
      className={'site-item' + (it.hidden ? ' hidden' : '') + (it.featured ? ' featured' : '') + (over ? ' over' : '')}
      draggable={!edit}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', it.id);
        p.onDragStart();
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        p.onDropBefore();
      }}
    >
      <span className="grip" title="Drag to reorder or move to another section">⋮⋮</span>
      <select
        className="site-kind"
        value={it.kind}
        title={KIND_LABEL[it.kind]}
        onChange={(e) => p.onChange({ kind: e.target.value as SiteKind })}
      >
        {(it.kind === 'note' || it.kind === 'file' ? (['note', 'file'] as SiteKind[]) : (['video', 'game', 'link'] as SiteKind[])).map((k) => (
          <option key={k} value={k}>
            {KIND_ICON[k]} {KIND_LABEL[k]}
          </option>
        ))}
      </select>
      <div className="site-item-text">
        {edit ? (
          <InlineEdit
            value={it.title}
            onDone={(v) => {
              setEdit(false);
              if (v?.trim() && v.trim() !== it.title) p.onChange({ title: v.trim() });
            }}
          />
        ) : (
          <span className="site-title" onClick={() => setEdit(true)} title="Click to rename">
            {it.title}
            {it.hidden && <span className="badge">hidden</span>}
          </span>
        )}
        <span className="site-meta">
          {KIND_LABEL[it.kind]} · {meta} · {relDate(it.updatedAt)}
        </span>
      </div>
      <select
        className="site-move"
        value={it.sectionId ?? OTHER}
        title="Section"
        onChange={(e) => p.onChange({ sectionId: e.target.value === OTHER ? null : e.target.value })}
      >
        {p.sections.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
        <option value={OTHER}>Other</option>
      </select>
      <a className="icon-btn" href={href} target="_blank" rel="noopener" title="Open">
        ↗
      </a>
      <button
        className={'icon-btn site-star' + (it.featured ? ' on' : '')}
        title={it.featured ? 'Shown at the top of the class page (Now) – click to remove' : 'Show at the top of the class page (Now)'}
        aria-pressed={it.featured}
        onClick={() => p.onChange({ featured: !it.featured })}
      >
        {it.featured ? '★' : '☆'}
      </button>
      <button
        className="icon-btn"
        title={it.hidden ? 'Hidden from students – click to show' : 'Visible to students – click to hide'}
        onClick={() => p.onChange({ hidden: !it.hidden })}
      >
        {it.hidden ? '🙈' : '👁'}
      </button>
      {p.copyTargets.length > 0 && (
        <select
          className="site-copy"
          value=""
          title="Copy to another class"
          aria-label="Copy to another class"
          onChange={(e) => {
            const k = p.copyTargets.find((c) => c.id === e.target.value);
            if (k) p.onCopy(k);
          }}
        >
          <option value="">⧉</option>
          <option value="" disabled>Copy to class…</option>
          {p.copyTargets.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      )}
      <button className="icon-btn danger" title="Remove from the site" onClick={p.onDelete}>
        ×
      </button>
    </div>
  );
}

/** Ścieżka linku bez adresu – gra dodana pod starym adresem (sslip.io) też liczy się jako dodana. */
function urlPath(u: string | null | undefined) {
  try {
    const x = new URL(u ?? '');
    return x.pathname + x.search;
  } catch {
    return u ?? '';
  }
}
