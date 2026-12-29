/**
 * Katalog gier – dane z serwera (wymaga logowania). Trzymane w pamięci, wczytywane raz po wejściu do zakładki.
 * Dostęp do plików i gier sprawdza serwer (canAccess); tutaj tylko pokazujemy jego odpowiedź.
 */
import { create } from 'zustand';
import { call } from './api';
import type { Lang } from '../i18n';

export type GameKind = 'online' | 'print';
export type FileRole = 'preview' | 'video' | 'rules' | 'cards' | 'board' | 'key' | 'script' | 'other';
export type GroupSize = 'individual' | 'pairs' | 'groups' | 'class';
export type Noise = 'quiet' | 'medium' | 'loud';

export interface GameVariant {
  id: string;
  name: string;
  levelIds: string[];
  topicIds: string[];
  difficulty: string | null;
  durationMin: number | null;
  groupSize: GroupSize | null;
  noise: Noise | null;
  access: 'free' | 'pro';
  canAccess: boolean;
}

export interface GameFile {
  id: string;
  variantId: string | null;
  role: FileRole;
  lang: 'en' | 'pl' | null;
  name: string;
  mime: string;
  size: number;
  canAccess: boolean;
}

export interface Game {
  id: string;
  slug: string;
  kind: GameKind;
  playUrl: string | null;
  titleEn: string;
  titlePl: string;
  summaryEn: string;
  summaryPl: string;
  videoUrl: string | null;
  language: string;
  status: 'draft' | 'ready';
  published: boolean;
  position: number;
  updatedAt: number;
  tests: number;
  variants: GameVariant[];
  files: GameFile[];
}

export const FILE_ROLES: FileRole[] = ['rules', 'cards', 'board', 'key', 'script', 'other', 'preview', 'video'];
export const GROUP_SIZES: GroupSize[] = ['individual', 'pairs', 'groups', 'class'];
export const NOISES: Noise[] = ['quiet', 'medium', 'loud'];

interface GamesState {
  games: Game[];
  loaded: boolean;
  loading: boolean;
  error: string;
}

export const useGames = create<GamesState>(() => ({ games: [], loaded: false, loading: false, error: '' }));

export async function loadGames(force = false) {
  const s = useGames.getState();
  if (s.loading || (s.loaded && !force)) return;
  useGames.setState({ loading: true, error: '' });
  try {
    const { games } = await call<{ games: Game[] }>('/api/games');
    useGames.setState({ games, loaded: true, loading: false });
  } catch (e) {
    useGames.setState({ loading: false, error: (e as Error).message });
  }
}

/** Po wylogowaniu / zalogowaniu na inne konto katalog wczytuje się od nowa. */
export const resetGames = () => useGames.setState({ games: [], loaded: false, error: '' });

function put(g: Game) {
  const games = useGames.getState().games;
  useGames.setState({ games: games.some((x) => x.id === g.id) ? games.map((x) => (x.id === g.id ? g : x)) : [...games, g] });
  return g;
}

// ---------- wygląd ----------

export const gameTitle = (g: Game, lang: Lang) => (lang === 'pl' ? g.titlePl || g.titleEn : g.titleEn || g.titlePl);
export const gameSummary = (g: Game, lang: Lang) => (lang === 'pl' ? g.summaryPl || g.summaryEn : g.summaryEn || g.summaryPl);

export const fileUrl = (g: Game, f: GameFile, inline = false) =>
  `/api/games/${encodeURIComponent(g.id)}/files/${f.id}${inline ? '?inline=1' : ''}`;
export const zipUrl = (g: Game, variantId?: string | null) =>
  `/api/games/${encodeURIComponent(g.id)}/zip${variantId ? '?variant=' + variantId : ''}`;

export const previewOf = (g: Game) => g.files.find((f) => f.role === 'preview' && f.mime.startsWith('image/'));

/** Pliki do pobrania dla wariantu: pliki całej gry + tego wariantu (bez podglądu i nagrania). */
export const downloadsFor = (g: Game, variantId: string | null) =>
  g.files.filter((f) => f.role !== 'preview' && f.role !== 'video' && (f.variantId === null || f.variantId === variantId));

/** Liczba Year z id poziomu ("level:year-8" → 8), dla zakresu "Y8–10". */
export const yearNum = (levelId: string) => Number(levelId.match(/year-(\d+)$/)?.[1] ?? NaN);

export function yearsLabel(levelIds: string[]) {
  const n = [...new Set(levelIds.map(yearNum).filter((x) => !isNaN(x)))].sort((a, b) => a - b);
  if (!n.length) return '';
  const contiguous = n.every((x, i) => i === 0 || x === n[i - 1] + 1);
  return 'Y' + (n.length === 1 ? n[0] : contiguous ? `${n[0]}–${n[n.length - 1]}` : n.join(', '));
}

export const allLevels = (g: Game) => [...new Set(g.variants.flatMap((v) => v.levelIds))];
export const allTopics = (g: Game) => [...new Set(g.variants.flatMap((v) => v.topicIds))];

export function durationLabel(g: Game) {
  const d = g.variants.map((v) => v.durationMin).filter((x): x is number => !!x);
  if (!d.length) return '';
  const lo = Math.min(...d);
  const hi = Math.max(...d);
  return lo === hi ? `${lo} min` : `${lo}–${hi} min`;
}

// ---------- tryb lekcji: propozycje gier ----------

export interface GameSuggestion {
  game: Game;
  variant: GameVariant;
  /** 0 = ten temat i Year, 1 = ten temat, sąsiedni Year, 2 = temat pokrewny */
  group: 0 | 1 | 2;
}

/**
 * Kolejność (plan 5.2): ten sam temat i poziom, potem ten sam temat z sąsiedniego poziomu, na końcu tematy pokrewne.
 * W każdej grupie najpierw gry ze statusem "ready". Jedna propozycja na grę (najlepiej pasujący wariant).
 */
export function suggestGames(games: Game[], topicId: string, levelId: string, relatedIds: string[]): GameSuggestion[] {
  const y = yearNum(levelId);
  const near = (v: GameVariant) => v.levelIds.some((l) => Math.abs(yearNum(l) - y) === 1);
  const out: GameSuggestion[] = [];
  for (const game of games) {
    let best: GameSuggestion | null = null;
    for (const variant of game.variants) {
      const group: 0 | 1 | 2 | null = variant.topicIds.includes(topicId)
        ? variant.levelIds.includes(levelId) ? 0 : near(variant) ? 1 : null
        : variant.topicIds.some((t) => relatedIds.includes(t)) && (variant.levelIds.includes(levelId) || near(variant)) ? 2 : null;
      if (group !== null && (!best || group < best.group)) best = { game, variant, group };
    }
    if (best) out.push(best);
  }
  const ready = (s: GameSuggestion) => (s.game.status === 'ready' ? 0 : 1);
  return out.sort((a, b) => a.group - b.group || ready(a) - ready(b) || a.game.position - b.game.position);
}

// ---------- panel gier (admin) ----------

export const createGame = async (titleEn: string) => put((await call<{ game: Game }>('/api/games', { method: 'POST', json: { titleEn } })).game);

export const updateGame = async (id: string, patch: Partial<Pick<Game, 'titleEn' | 'titlePl' | 'summaryEn' | 'summaryPl' | 'videoUrl' | 'language' | 'status' | 'published' | 'slug'>>) =>
  put((await call<{ game: Game }>('/api/games/' + encodeURIComponent(id), { method: 'PATCH', json: patch })).game);

export async function deleteGame(id: string) {
  await call('/api/games/' + encodeURIComponent(id), { method: 'DELETE' });
  useGames.setState({ games: useGames.getState().games.filter((g) => g.id !== id) });
}

export const addVariant = async (gameId: string, copyFrom?: string) =>
  put((await call<{ game: Game }>(`/api/games/${encodeURIComponent(gameId)}/variants`, { method: 'POST', json: { copyFrom } })).game);

export const updateVariant = async (id: string, patch: Partial<Omit<GameVariant, 'id' | 'canAccess'>>) =>
  put((await call<{ game: Game }>('/api/games/variants/' + id, { method: 'PATCH', json: patch })).game);

export const deleteVariant = async (id: string) => put((await call<{ game: Game }>('/api/games/variants/' + id, { method: 'DELETE' })).game);

export function uploadGameFile(gameId: string, file: File, opts: { variantId?: string | null; role?: FileRole } = {}) {
  const f = new FormData();
  f.set('file', file);
  if (opts.variantId) f.set('variantId', opts.variantId);
  if (opts.role) f.set('role', opts.role);
  return call<{ game: Game }>(`/api/games/${encodeURIComponent(gameId)}/files`, { method: 'POST', body: f }).then((r) => put(r.game));
}

export const updateGameFile = async (id: string, patch: Partial<Pick<GameFile, 'role' | 'lang' | 'name' | 'variantId'>>) =>
  put((await call<{ game: Game }>('/api/games/files/' + id, { method: 'PATCH', json: patch })).game);

export const deleteGameFile = async (id: string) => put((await call<{ game: Game }>('/api/games/files/' + id, { method: 'DELETE' })).game);

// ---------- dziennik testów (admin) ----------

export interface GameTest {
  id: string;
  variantId: string | null;
  date: string;
  className: string | null;
  studentsCount: number | null;
  realDurationMin: number | null;
  actualNoise: Noise | null;
  questionsAsked: string | null;
  whatBroke: string | null;
  fixNext: string | null;
  playAgain: boolean | null;
}

export const loadTests = (gameId: string) =>
  call<{ tests: GameTest[] }>(`/api/games/${encodeURIComponent(gameId)}/tests`).then((r) => r.tests);

export async function addTest(gameId: string, t: Omit<GameTest, 'id'>) {
  await call(`/api/games/${encodeURIComponent(gameId)}/tests`, { method: 'POST', json: t });
  const g = useGames.getState().games.find((x) => x.id === gameId);
  if (g) put({ ...g, tests: g.tests + 1 });
}

export async function deleteTest(gameId: string, id: string) {
  await call('/api/games/tests/' + id, { method: 'DELETE' });
  const g = useGames.getState().games.find((x) => x.id === gameId);
  if (g) put({ ...g, tests: Math.max(0, g.tests - 1) });
}

// ---------- lista gotowości gry do druku ----------

export interface ReadyCheck {
  key: 'preview' | 'summary' | 'variant' | 'details' | 'rules' | 'materials' | 'key' | 'tested';
  ok: boolean;
  /** false = warto, ale nie jest konieczne */
  required: boolean;
}

export function readiness(g: Game): ReadyCheck[] {
  const roles = new Set(g.files.map((f) => f.role));
  return [
    { key: 'preview', ok: !!previewOf(g), required: true },
    { key: 'summary', ok: !!(g.summaryEn || g.summaryPl), required: true },
    { key: 'variant', ok: g.variants.some((v) => v.levelIds.length && v.topicIds.length), required: true },
    { key: 'details', ok: g.variants.length > 0 && g.variants.every((v) => v.durationMin && v.groupSize), required: true },
    { key: 'rules', ok: roles.has('rules') || !!g.videoUrl || roles.has('video'), required: true },
    { key: 'materials', ok: roles.has('cards') || roles.has('board'), required: true },
    { key: 'key', ok: roles.has('key'), required: false },
    { key: 'tested', ok: g.tests > 0, required: false },
  ];
}
