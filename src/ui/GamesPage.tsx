/**
 * Zakładka Games: katalog gier (kafelki + filtry) i podstrona gry (warianty, pliki, Play).
 * Gry online działają w odizolowanej ramce (GamePlayer), bez dostępu do notatek i logowania.
 */
import { useEffect, useRef, useState } from 'react';
import { nameOf, useLevels, useTopics } from '../data/catalog';
import {
  allLevels, allTopics, createGame, downloadsFor, durationLabel, fileUrl, gameSummary, gameTitle, GROUP_SIZES, loadGames,
  previewOf, resetGames, useGames, yearsLabel, zipUrl, type Game, type GameFile, type GameVariant,
} from '../data/games';
import { useT, type TKey } from '../i18n';
import { SignIn } from './Account';
import { GameEditor } from './GameEditor';
import { goGame } from './nav';
import { useUI } from './store';

/** Wczytuje katalog po zalogowaniu (i od nowa po zmianie konta). */
export function useGameCatalog() {
  const userId = useUI((s) => s.user?.id);
  const state = useGames();
  const seen = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!userId) return;
    if (seen.current && seen.current !== userId) resetGames();
    seen.current = userId;
    void loadGames();
  }, [userId]);
  return { ...state, signedIn: !!userId };
}

export function GamesPage() {
  const t = useT();
  const slug = useUI((s) => s.gameSlug);
  const { games, loaded, error, signedIn } = useGameCatalog();

  let body;
  if (!signedIn) {
    body = (
      <div className="games-signin">
        <SignIn hint={t('games.signIn')} />
      </div>
    );
  } else if (error) {
    body = (
      <p className="muted">
        {error}{' '}
        <button className="link-btn" onClick={() => void loadGames(true)}>
          {t('games.retry')}
        </button>
      </p>
    );
  } else if (!loaded) {
    body = <p className="muted">{t('games.loading')}</p>;
  } else if (slug) {
    const g = games.find((x) => x.slug === slug);
    body = g ? <GameDetail key={g.id} game={g} /> : <p className="muted">{t('games.notFound')}</p>;
  } else {
    body = <Catalogue games={games} />;
  }

  return (
    <div className="page">
      <div className="page-inner wide">{body}</div>
    </div>
  );
}

// ---------- katalog ----------

interface Filters {
  topic: string;
  level: string;
  kind: '' | 'online' | 'print';
  time: number;
  group: string;
}
const NO_FILTERS: Filters = { topic: '', level: '', kind: '', time: 0, group: '' };

function variantMatches(v: GameVariant, f: Filters) {
  return (
    (!f.topic || v.topicIds.includes(f.topic)) &&
    (!f.level || v.levelIds.includes(f.level)) &&
    (!f.time || (v.durationMin !== null && v.durationMin <= f.time)) &&
    (!f.group || v.groupSize === f.group)
  );
}

function Catalogue({ games }: { games: Game[] }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const admin = useUI((s) => s.user?.role === 'admin');
  const topics = useTopics();
  const levels = useLevels();
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const set = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));

  const shown = games.filter(
    (g) => (!f.kind || g.kind === f.kind) && (g.variants.some((v) => variantMatches(v, f)) || (!g.variants.length && f === NO_FILTERS)),
  );
  // w filtrze tylko tematy i Years, które mają jakąś grę
  const usedTopics = new Set(games.flatMap(allTopics));
  const usedLevels = new Set(games.flatMap(allLevels));
  const filtered = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);

  const addPrintable = async () => {
    const g = await createGame(t('games.newTitle'));
    goGame(g.slug);
  };

  return (
    <>
      <div className="games-head">
        <h1>{t('tab.games')}</h1>
        {admin && (
          <button className="primary" onClick={() => void addPrintable()}>
            + {t('games.addPrintable')}
          </button>
        )}
      </div>

      <div className="games-filters">
        <select value={f.topic} onChange={(e) => set({ topic: e.target.value })}>
          <option value="">{t('games.f.anyTopic')}</option>
          {topics
            .filter((x) => usedTopics.has(x.id))
            .sort((a, b) => nameOf(a, lang).localeCompare(nameOf(b, lang)))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {nameOf(x, lang)}
              </option>
            ))}
        </select>
        <select value={f.level} onChange={(e) => set({ level: e.target.value })}>
          <option value="">{t('games.f.anyYear')}</option>
          {levels
            .filter((l) => usedLevels.has(l.id))
            .map((l) => (
              <option key={l.id} value={l.id}>
                {nameOf(l, lang)}
              </option>
            ))}
        </select>
        <div className="chips small">
          {(['', 'online', 'print'] as const).map((k) => (
            <button key={k} className={'chip' + (f.kind === k ? ' active' : '')} onClick={() => set({ kind: k })}>
              {t(k === '' ? 'games.f.all' : k === 'online' ? 'games.online' : 'games.print')}
            </button>
          ))}
        </div>
        <select value={f.time} onChange={(e) => set({ time: Number(e.target.value) })}>
          <option value={0}>{t('games.f.anyTime')}</option>
          {[10, 20, 30, 45].map((m) => (
            <option key={m} value={m}>
              ≤ {m} min
            </option>
          ))}
        </select>
        <select value={f.group} onChange={(e) => set({ group: e.target.value })}>
          <option value="">{t('games.f.anyGroup')}</option>
          {GROUP_SIZES.map((g) => (
            <option key={g} value={g}>
              {t(('games.group.' + g) as TKey)}
            </option>
          ))}
        </select>
        {filtered && (
          <button className="link-btn" onClick={() => setF(NO_FILTERS)}>
            {t('games.f.clear')}
          </button>
        )}
      </div>

      {shown.length ? (
        <div className="games-grid">
          {shown.map((g) => (
            <GameTile key={g.id} g={g} admin={admin} />
          ))}
        </div>
      ) : (
        <p className="muted">{games.length ? t('games.noMatch') : t('games.empty')}</p>
      )}
    </>
  );
}

function GameTile({ g, admin }: { g: Game; admin: boolean }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const preview = previewOf(g);
  const meta = [t(g.kind === 'online' ? 'games.online' : 'games.print'), yearsLabel(allLevels(g)), durationLabel(g)].filter(Boolean).join(' · ');
  return (
    <button className="game-tile" onClick={() => goGame(g.slug)}>
      <div className={'game-thumb ' + g.kind}>
        {preview ? <img src={fileUrl(g, preview, true)} alt="" loading="lazy" /> : <span>{g.kind === 'online' ? '🕹️' : '🖨️'}</span>}
      </div>
      <div className="game-tile-body">
        <b>{gameTitle(g, lang)}</b>
        <span className="muted-s">{meta}</span>
        {admin && <GameBadges g={g} />}
      </div>
    </button>
  );
}

export function GameBadges({ g }: { g: Game }) {
  const t = useT();
  return (
    <span className="game-badges">
      {!g.published && <span className="badge gray">{t('games.hidden')}</span>}
      {g.status === 'draft' && <span className="badge amber">{t('games.draft')}</span>}
    </span>
  );
}

// ---------- podstrona gry ----------

export const playGame = (g: Game, lang: Parameters<typeof gameTitle>[1]) =>
  g.playUrl && useUI.setState({ playing: { url: g.playUrl, title: gameTitle(g, lang) } });

function youtubeId(url: string) {
  return url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)?.[1] ?? null;
}

function GameDetail({ game: g }: { game: Game }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const admin = useUI((s) => s.user?.role === 'admin');
  const [editing, setEditing] = useState(false);
  const [variantId, setVariantId] = useState<string | null>(g.variants[0]?.id ?? null);
  const variant = g.variants.find((v) => v.id === variantId) ?? g.variants[0];

  const preview = previewOf(g);
  const videoFile = g.files.find((f) => f.role === 'video');
  const yt = g.videoUrl ? youtubeId(g.videoUrl) : null;
  const files = downloadsFor(g, variant?.id ?? null);
  const locked = files.some((f) => !f.canAccess) || (variant && !variant.canAccess);

  return (
    <div className="game-detail">
      <button className="link-btn back" onClick={() => goGame(null)}>
        ← {t('games.all')}
      </button>

      <div className="game-detail-head">
        <div>
          <h1>{gameTitle(g, lang)}</h1>
          <span className="muted-s">
            {t(g.kind === 'online' ? 'games.online' : 'games.print')}
            {g.language && ' · ' + g.language.toUpperCase().replace(',', ' + ')}
          </span>{' '}
          {admin && <GameBadges g={g} />}
        </div>
        <div className="game-actions">
          {g.playUrl && (!variant || variant.canAccess) && (
            <button className="primary big" onClick={() => playGame(g, lang)}>
              ▶ {t('games.play')}
            </button>
          )}
          {admin && (
            <button className={editing ? 'primary' : undefined} onClick={() => setEditing((e) => !e)}>
              {editing ? t('games.doneEditing') : '✎ ' + t('games.edit')}
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <GameEditor game={g} onDeleted={() => goGame(null)} />
      ) : (
        <>
          {gameSummary(g, lang) && <p className="game-summary">{gameSummary(g, lang)}</p>}

          {(preview || yt || videoFile) && (
            <div className="game-media">
              {yt ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${yt}`}
                  title={t('games.video')}
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                />
              ) : videoFile ? (
                <video src={fileUrl(g, videoFile, true)} controls preload="metadata" />
              ) : null}
              {preview && <img src={fileUrl(g, preview, true)} alt="" />}
            </div>
          )}
          {g.videoUrl && !yt && (
            <p>
              <a href={g.videoUrl} target="_blank" rel="noreferrer noopener">
                🎬 {t('games.video')}
              </a>
            </p>
          )}

          {g.variants.length > 1 && (
            <div className="chips game-variants">
              {g.variants.map((v) => (
                <button key={v.id} className={'chip' + (v.id === variant?.id ? ' active' : '')} onClick={() => setVariantId(v.id)}>
                  {v.name || yearsLabel(v.levelIds) || t('games.variant')}
                </button>
              ))}
            </div>
          )}
          {variant && <VariantFacts v={variant} />}

          {(files.length > 0 || g.kind === 'print') && (
            <section className="game-files">
              <div className="game-files-head">
                <h2>{t('games.downloads')}</h2>
                {files.some((f) => f.canAccess) && (
                  <a className="button primary small" href={zipUrl(g, variant?.id)} download>
                    ⬇ {t('games.zip')}
                  </a>
                )}
              </div>
              {files.length ? (
                <div className="tidy-list">
                  {files.map((f) => (
                    <FileRow key={f.id} g={g} f={f} />
                  ))}
                </div>
              ) : (
                <p className="muted">{t('games.noFiles')}</p>
              )}
              {locked && <p className="muted-s">🔒 {t('games.locked')}</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}

const NOISE_ICON = { quiet: '🔈', medium: '🔉', loud: '🔊' } as const;

export function VariantFacts({ v }: { v: GameVariant }) {
  const t = useT();
  const lang = useUI((s) => s.lang);
  const topics = useTopics();
  const levels = useLevels();
  const facts: [string, string][] = [];
  const years = v.levelIds.map((id) => levels.find((l) => l.id === id)).filter((l) => !!l).map((l) => nameOf(l, lang));
  if (years.length) facts.push(['🎓', years.join(', ')]);
  const tps = v.topicIds.map((id) => topics.find((x) => x.id === id)).filter((x) => !!x).map((x) => nameOf(x, lang));
  if (tps.length) facts.push(['📚', tps.join(', ')]);
  if (v.difficulty) facts.push(['📈', v.difficulty]);
  if (v.durationMin) facts.push(['⏱', `${v.durationMin} min`]);
  if (v.groupSize) facts.push(['👥', t(('games.group.' + v.groupSize) as TKey)]);
  if (v.noise) facts.push([NOISE_ICON[v.noise], t(('games.noise.' + v.noise) as TKey)]);
  if (!facts.length) return null;
  return (
    <div className="variant-facts">
      {facts.map(([icon, text]) => (
        <span key={icon}>
          {icon} {text}
        </span>
      ))}
    </div>
  );
}

const kb = (n: number) => (n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

function FileRow({ g, f }: { g: Game; f: GameFile }) {
  const t = useT();
  return (
    <div className={'tidy-row game-file' + (f.role === 'key' ? ' key' : '')}>
      <span className="tidy-what">
        <span className={'role role-' + f.role}>{t(('games.role.' + f.role) as TKey)}</span>
        <span className="game-file-name">{f.name}</span>
        {f.lang && <span className="badge gray">{f.lang.toUpperCase()}</span>}
      </span>
      <span className="muted-s">{kb(f.size)}</span>
      {f.canAccess ? (
        <span className="game-file-links">
          {f.mime === 'application/pdf' && (
            <a className="link-btn" href={fileUrl(g, f, true)} target="_blank" rel="noreferrer">
              {t('games.view')}
            </a>
          )}
          <a className="link-btn" href={fileUrl(g, f)} download>
            ⬇
          </a>
        </span>
      ) : (
        <span className="muted-s">🔒</span>
      )}
    </div>
  );
}

// ---------- okno gry online ----------

/** Gra w odizolowanej ramce na cały ekran. Esc albo „← Games” w grze zamyka. */
export function GamePlayer() {
  const t = useT();
  const playing = useUI((s) => s.playing);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!playing) return;
    const close = () => useUI.setState({ playing: null });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onMsg = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && (e.data as { type?: string })?.type === 'mathdesk:close-game') close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('message', onMsg);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('message', onMsg);
    };
  }, [playing]);
  if (!playing) return null;
  return (
    <div className="player">
      <div className="player-bar">
        <b>{playing.title}</b>
        <button onClick={() => frame.current?.requestFullscreen?.()}>{t('games.fullscreen')}</button>
        <button className="primary" onClick={() => useUI.setState({ playing: null })}>
          ✕ {t('games.close')}
        </button>
      </div>
      <iframe
        ref={frame}
        src={playing.url}
        title={playing.title}
        sandbox="allow-scripts allow-popups allow-modals allow-pointer-lock"
        allow="fullscreen"
      />
    </div>
  );
}
