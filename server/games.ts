/**
 * Katalog gier (główny produkt).
 *
 *   GET  /api/games                      katalog (admin widzi wszystko, nauczyciel tylko gry włączone do katalogu)
 *   GET  /api/games/:id/files/:fid       plik gry (podgląd i nagranie dla każdego, reszta według canAccess)
 *   GET  /api/games/:id/zip?variant=…    wszystkie pliki gry / wariantu w jednym ZIP
 *   panel gier (tylko admin): dodawanie gier do druku, warianty, pliki, dziennik testów
 *
 * Gry online leżą w folderze games/<slug>/ (wydawane pod /play/…); przy starcie serwera każda nowa gra
 * z game.json trafia do katalogu. Potem opis, warianty i widoczność zmienia się w panelu.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Db } from './db.ts';
import { canAccess, type Access, type AccessUser } from './access.ts';
import { ALLOWED_TYPES_TEXT, detectFileType } from './filetype.ts';
import { slugify } from './site.ts';
import { makeZip } from './zip.ts';

const MAX_FILE = 40 * 1024 * 1024;
const ROLES = ['preview', 'video', 'rules', 'cards', 'board', 'key', 'script', 'other'] as const;
/** pliki „do obejrzenia” – dostępne dla każdego, kto widzi grę */
const OPEN_ROLES = new Set(['preview', 'video']);
const INLINE = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm']);
const GROUP_SIZES = new Set(['individual', 'pairs', 'groups', 'class']);
const NOISES = new Set(['quiet', 'medium', 'loud']);

interface GameRow {
  id: string;
  slug: string;
  kind: 'online' | 'print';
  entry: string | null;
  title_en: string;
  title_pl: string;
  summary_en: string;
  summary_pl: string;
  video_url: string | null;
  language: string;
  status: string;
  published: boolean;
  position: number;
  updated_at: Date | string;
}

interface VariantRow {
  id: string;
  game_id: string;
  name: string;
  level_ids: string[];
  topic_ids: string[];
  difficulty: string | null;
  duration_min: number | null;
  group_size: string | null;
  noise: string | null;
  access: Access;
  position: number;
}

interface FileRow {
  id: string;
  game_id: string;
  variant_id: string | null;
  role: string;
  lang: string | null;
  name: string;
  mime: string;
  size: number;
  position: number;
}

interface GameJson {
  id: string;
  title?: { en?: string; pl?: string };
  summary?: { en?: string; pl?: string };
  entry?: string;
  language?: string;
  topics?: string[];
  levels?: string[];
  duration_min?: number;
  group_size?: string;
  noise?: string;
}

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 50) : undefined);

/** Plik całej gry: dostępny, jeśli któryś wariant jest dostępny (albo gra nie ma wariantów). */
function fileAccess(user: AccessUser, f: FileRow, variants: VariantRow[]) {
  if (OPEN_ROLES.has(f.role)) return true;
  if (f.variant_id) {
    const v = variants.find((x) => x.id === f.variant_id);
    return v ? canAccess(user, v) : false;
  }
  return variants.length ? variants.some((v) => canAccess(user, v)) : canAccess(user, { access: 'pro' });
}

/** Dopisuje do katalogu gry online z folderu games/, których jeszcze nie ma (nie nadpisuje zmian z panelu). */
export async function seedOnlineGames(db: Db, dir = './games') {
  if (!existsSync(dir)) return;
  for (const slug of readdirSync(dir)) {
    const file = `${dir}/${slug}/game.json`;
    if (!existsSync(file)) continue;
    let g: GameJson;
    try {
      g = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      console.error('[games] bad game.json:', file);
      continue;
    }
    const { rows } = await db.query('select 1 from games where slug = $1', [slug]);
    if (rows.length) continue;
    const id = 'online:' + slug;
    const { rows: pos } = await db.query<{ p: number }>('select coalesce(max(position), 0) + 1 as p from games');
    await db.query(
      `insert into games (id, slug, kind, entry, title_en, title_pl, summary_en, summary_pl, language, status, published, position)
       values ($1, $2, 'online', $3, $4, $5, $6, $7, $8, 'ready', false, $9)`,
      [id, slug, g.entry ?? 'index.html', g.title?.en ?? slug, g.title?.pl ?? '', g.summary?.en ?? '', g.summary?.pl ?? '', g.language ?? 'en', pos[0].p],
    );
    await db.query(
      `insert into game_variants (id, game_id, name, level_ids, topic_ids, duration_min, group_size, noise, access)
       values ($1, $2, '', $3, $4, $5, $6, $7, 'pro')`,
      [
        id + ':v1',
        id,
        JSON.stringify((g.levels ?? []).map((l) => (l.startsWith('level:') ? l : 'level:' + l))),
        JSON.stringify((g.topics ?? []).map((t) => (t.startsWith('topic:') ? t : 'topic:' + t))),
        g.duration_min ?? null,
        g.group_size ?? null,
        g.noise ?? null,
      ],
    );
    console.log('[games] added online game', slug);
  }
}

export function registerGames(app: Hono<any>, db: Db, requireUser: MiddlewareHandler, requireAdmin: MiddlewareHandler) {
  const user = (c: Context) => c.get('user') as AccessUser;
  const isAdmin = (c: Context) => user(c).role === 'admin';

  async function load(where: string, params: unknown[]) {
    const { rows: games } = await db.query<GameRow>(`select * from games ${where} order by position, created_at`, params);
    const gameIds = games.map((g) => g.id);
    if (!gameIds.length) return { games, variants: [] as VariantRow[], files: [] as FileRow[] };
    const { rows: variants } = await db.query<VariantRow>(
      'select * from game_variants where game_id = any($1) order by position, id',
      [gameIds],
    );
    const { rows: files } = await db.query<FileRow>(
      `select id, game_id, variant_id, role, lang, name, mime, size, position from game_files
       where game_id = any($1) order by position, created_at`,
      [gameIds],
    );
    return { games, variants, files };
  }

  function json(u: AccessUser, g: GameRow, variants: VariantRow[], files: FileRow[], tests = 0) {
    const vs = variants.filter((v) => v.game_id === g.id);
    return {
      id: g.id,
      slug: g.slug,
      kind: g.kind,
      playUrl: g.kind === 'online' ? `/play/${g.slug}/${g.entry ?? 'index.html'}` : null,
      titleEn: g.title_en,
      titlePl: g.title_pl,
      summaryEn: g.summary_en,
      summaryPl: g.summary_pl,
      videoUrl: g.video_url,
      language: g.language,
      status: g.status,
      published: g.published,
      position: g.position,
      updatedAt: new Date(g.updated_at).getTime(),
      tests,
      variants: vs.map((v) => ({
        id: v.id,
        name: v.name,
        levelIds: v.level_ids ?? [],
        topicIds: v.topic_ids ?? [],
        difficulty: v.difficulty,
        durationMin: v.duration_min,
        groupSize: v.group_size,
        noise: v.noise,
        access: v.access,
        canAccess: canAccess(u, v),
      })),
      files: files
        .filter((f) => f.game_id === g.id)
        .map((f) => ({
          id: f.id,
          variantId: f.variant_id,
          role: f.role,
          lang: f.lang,
          name: f.name,
          mime: f.mime,
          size: f.size,
          canAccess: fileAccess(u, f, vs),
        })),
    };
  }

  /** Gra widoczna dla tego użytkownika (admin: każda; nauczyciel: tylko włączona do katalogu). */
  async function visibleGame(c: Context, id: string) {
    const { games, variants, files } = await load(isAdmin(c) ? 'where id = $1' : 'where id = $1 and published', [id]);
    return games[0] ? { game: games[0], variants, files } : null;
  }

  async function gameJson(c: Context, id: string) {
    const v = await visibleGame(c, id);
    if (!v) return null;
    const { rows } = await db.query<{ n: number }>('select count(*)::int as n from game_tests where game_id = $1', [id]);
    return json(user(c), v.game, v.variants, v.files, rows[0].n);
  }

  // ---------- katalog ----------

  app.get('/api/games', requireUser, async (c) => {
    const { games, variants, files } = await load(isAdmin(c) ? '' : 'where published', []);
    const { rows: tests } = await db.query<{ game_id: string; n: number }>(
      'select game_id, count(*)::int as n from game_tests group by game_id',
    );
    const u = user(c);
    return c.json({
      games: games.map((g) => json(u, g, variants, files, isAdmin(c) ? (tests.find((t) => t.game_id === g.id)?.n ?? 0) : 0)),
    });
  });

  app.get('/api/games/:id/files/:fid', requireUser, async (c) => {
    const v = await visibleGame(c, c.req.param('id'));
    const f = v?.files.find((x) => x.id === c.req.param('fid'));
    if (!v || !f) return c.json({ error: 'Not found' }, 404);
    if (!fileAccess(user(c), f, v.variants)) return c.json({ error: 'Not included in your plan' }, 403);
    const { rows } = await db.query<{ data: Buffer }>('select data from game_files where id = $1', [f.id]);
    const inline = c.req.query('inline') === '1' && INLINE.has(f.mime);
    return c.body(new Uint8Array(rows[0].data), 200, {
      'Content-Type': f.mime,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  /** ZIP: pliki całej gry + wybranego wariantu (bez podglądu i nagrania). Klucz odpowiedzi wyraźnie oznaczony. */
  app.get('/api/games/:id/zip', requireUser, async (c) => {
    const v = await visibleGame(c, c.req.param('id'));
    if (!v) return c.json({ error: 'Not found' }, 404);
    const variantId = c.req.query('variant') || null;
    const variant = variantId ? v.variants.find((x) => x.id === variantId) : undefined;
    if (variantId && !variant) return c.json({ error: 'Not found' }, 404);
    const picked = v.files.filter(
      (f) => !OPEN_ROLES.has(f.role) && (f.variant_id === null || f.variant_id === variantId) && fileAccess(user(c), f, v.variants),
    );
    if (!picked.length) return c.json({ error: 'No files to download' }, 404);
    const { rows } = await db.query<{ id: string; data: Buffer }>('select id, data from game_files where id = any($1)', [
      picked.map((f) => f.id),
    ]);
    const used = new Set<string>();
    const entries = picked.map((f) => {
      let name = (f.role === 'key' ? 'ANSWER KEY - ' : '') + f.name;
      for (let i = 2; used.has(name.toLowerCase()); i++) name = name.replace(/(\.[^.]+)?$/, ` (${i})$1`);
      used.add(name.toLowerCase());
      return { name, data: new Uint8Array(rows.find((r) => r.id === f.id)!.data) };
    });
    const zipName = `${v.game.slug}${variant?.name ? '-' + slugify(variant.name) : ''}.zip`;
    return c.body(new Uint8Array(makeZip(entries)), 200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`,
      'Cache-Control': 'no-store',
    });
  });

  // ---------- panel gier (tylko admin) ----------

  async function uniqueSlug(base: string, exceptId?: string) {
    const root = slugify(base) === 'class' ? 'game' : slugify(base);
    for (let i = 1; ; i++) {
      const s = i === 1 ? root : `${root}-${i}`;
      const { rows } = await db.query<{ id: string }>('select id from games where slug = $1', [s]);
      if (!rows.length || rows[0].id === exceptId) return s;
    }
  }

  app.post('/api/games', requireAdmin, async (c) => {
    const b = await c.req.json<{ titleEn?: string }>();
    const title = str(b.titleEn, 200) || 'New game';
    const id = randomUUID();
    const { rows: pos } = await db.query<{ p: number }>('select coalesce(max(position), 0) + 1 as p from games');
    await db.query(
      `insert into games (id, slug, kind, owner_id, title_en, position) values ($1, $2, 'print', $3, $4, $5)`,
      [id, await uniqueSlug(title), user(c).id, title, pos[0].p],
    );
    await db.query(`insert into game_variants (id, game_id, name) values ($1, $2, '')`, [randomUUID(), id]);
    return c.json({ game: await gameJson(c, id) });
  });

  app.patch('/api/games/:id', requireAdmin, async (c) => {
    const id = c.req.param('id');
    const b = await c.req.json<Record<string, unknown>>();
    const set: Record<string, unknown> = {};
    const text: [string, string, number][] = [
      ['titleEn', 'title_en', 200], ['titlePl', 'title_pl', 200], ['summaryEn', 'summary_en', 4000], ['summaryPl', 'summary_pl', 4000],
    ];
    for (const [k, col, max] of text) if (str(b[k], max) !== undefined) set[col] = str(b[k], max);
    if ('videoUrl' in b) set.video_url = str(b.videoUrl, 500) || null;
    if (typeof b.language === 'string' && ['en', 'pl', 'en,pl'].includes(b.language)) set.language = b.language;
    if (b.status === 'draft' || b.status === 'ready') set.status = b.status;
    if (typeof b.published === 'boolean') set.published = b.published;
    if (typeof b.position === 'number') set.position = b.position;
    if (typeof b.slug === 'string') {
      const { rows } = await db.query<{ kind: string }>('select kind from games where id = $1', [id]);
      // gra online ma adres folderu w games/ – nie zmieniamy
      if (rows[0]?.kind === 'print') set.slug = await uniqueSlug(b.slug, id);
    }
    const cols = Object.keys(set);
    if (cols.length) {
      await db.query(
        `update games set ${cols.map((col, i) => `${col} = $${i + 2}`).join(', ')}, updated_at = now() where id = $1`,
        [id, ...cols.map((col) => set[col])],
      );
    }
    const g = await gameJson(c, id);
    return g ? c.json({ game: g }) : c.json({ error: 'Not found' }, 404);
  });

  app.delete('/api/games/:id', requireAdmin, async (c) => {
    // gry online usuwa się z folderu games/ (inaczej wróciłyby przy starcie); w panelu można je ukryć
    const { rows } = await db.query(`delete from games where id = $1 and kind = 'print' returning id`, [c.req.param('id')]);
    return rows.length ? c.json({ ok: true }) : c.json({ error: 'Online games can only be hidden' }, 400);
  });

  async function variantGame(vid: string) {
    const { rows } = await db.query<{ game_id: string }>('select game_id from game_variants where id = $1', [vid]);
    return rows[0]?.game_id ?? null;
  }

  app.post('/api/games/:id/variants', requireAdmin, async (c) => {
    const id = c.req.param('id');
    const b = await c.req.json<{ name?: string; copyFrom?: string }>().catch(() => ({}) as { name?: string; copyFrom?: string });
    const { rows: pos } = await db.query<{ p: number }>(
      'select coalesce(max(position), 0) + 1 as p from game_variants where game_id = $1',
      [id],
    );
    const vid = randomUUID();
    const src = b.copyFrom
      ? (await db.query<VariantRow>('select * from game_variants where id = $1 and game_id = $2', [b.copyFrom, id])).rows[0]
      : undefined;
    await db.query(
      `insert into game_variants (id, game_id, name, level_ids, topic_ids, difficulty, duration_min, group_size, noise, access, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        vid, id, str(b.name, 120) ?? '', JSON.stringify(src?.level_ids ?? []), JSON.stringify(src?.topic_ids ?? []),
        src?.difficulty ?? null, src?.duration_min ?? null, src?.group_size ?? null, src?.noise ?? null, src?.access ?? 'pro', pos[0].p,
      ],
    );
    return c.json({ game: await gameJson(c, id) });
  });

  app.patch('/api/games/variants/:vid', requireAdmin, async (c) => {
    const vid = c.req.param('vid');
    const gameId = await variantGame(vid);
    if (!gameId) return c.json({ error: 'Not found' }, 404);
    const b = await c.req.json<Record<string, unknown>>();
    const set: Record<string, unknown> = {};
    if (str(b.name, 120) !== undefined) set.name = str(b.name, 120);
    if (ids(b.levelIds)) set.level_ids = JSON.stringify(ids(b.levelIds));
    if (ids(b.topicIds)) set.topic_ids = JSON.stringify(ids(b.topicIds));
    if ('difficulty' in b) set.difficulty = str(b.difficulty, 60) || null;
    if ('durationMin' in b) set.duration_min = typeof b.durationMin === 'number' && b.durationMin > 0 ? Math.round(b.durationMin) : null;
    if ('groupSize' in b) set.group_size = GROUP_SIZES.has(b.groupSize as string) ? b.groupSize : null;
    if ('noise' in b) set.noise = NOISES.has(b.noise as string) ? b.noise : null;
    if (b.access === 'free' || b.access === 'pro') set.access = b.access;
    const cols = Object.keys(set);
    if (cols.length) {
      await db.query(`update game_variants set ${cols.map((col, i) => `${col} = $${i + 2}`).join(', ')} where id = $1`, [
        vid, ...cols.map((col) => set[col]),
      ]);
      await db.query('update games set updated_at = now() where id = $1', [gameId]);
    }
    return c.json({ game: await gameJson(c, gameId) });
  });

  app.delete('/api/games/variants/:vid', requireAdmin, async (c) => {
    const vid = c.req.param('vid');
    const gameId = await variantGame(vid);
    if (!gameId) return c.json({ error: 'Not found' }, 404);
    await db.query('delete from game_variants where id = $1', [vid]);
    return c.json({ game: await gameJson(c, gameId) });
  });

  app.post('/api/games/:id/files', requireAdmin, bodyLimit({ maxSize: MAX_FILE + 1024 * 1024 }), async (c) => {
    const id = c.req.param('id');
    const form = await c.req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return c.json({ error: 'Missing file' }, 400);
    if (file.size > MAX_FILE) return c.json({ error: 'File is too big (max 40 MB)' }, 400);
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = detectFileType(buf, file.name);
    if (!mime) return c.json({ error: `This file type is not allowed. Allowed: ${ALLOWED_TYPES_TEXT}` }, 400);
    const { rows: g } = await db.query('select 1 from games where id = $1', [id]);
    if (!g.length) return c.json({ error: 'Not found' }, 404);
    const variantId = String(form.get('variantId') ?? '') || null;
    if (variantId && (await variantGame(variantId)) !== id) return c.json({ error: 'Not found' }, 404);
    const roleIn = String(form.get('role') ?? '');
    // rola z formularza albo zgadnięta z typu i nazwy pliku
    const role = (ROLES as readonly string[]).includes(roleIn) ? roleIn : guessRole(file.name, mime);
    const lang = ['en', 'pl'].includes(String(form.get('lang'))) ? String(form.get('lang')) : guessLang(file.name);
    const { rows: pos } = await db.query<{ p: number }>(
      'select coalesce(max(position), 0) + 1 as p from game_files where game_id = $1',
      [id],
    );
    await db.query(
      `insert into game_files (id, game_id, variant_id, role, lang, name, mime, size, data, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [randomUUID(), id, variantId, role, lang, file.name.slice(0, 200) || 'file', mime, buf.length, buf, pos[0].p],
    );
    await db.query('update games set updated_at = now() where id = $1', [id]);
    return c.json({ game: await gameJson(c, id) });
  });

  app.patch('/api/games/files/:fid', requireAdmin, async (c) => {
    const fid = c.req.param('fid');
    const { rows } = await db.query<{ game_id: string }>('select game_id from game_files where id = $1', [fid]);
    if (!rows.length) return c.json({ error: 'Not found' }, 404);
    const gameId = rows[0].game_id;
    const b = await c.req.json<Record<string, unknown>>();
    const set: Record<string, unknown> = {};
    if ((ROLES as readonly string[]).includes(b.role as string)) set.role = b.role;
    if ('lang' in b) set.lang = b.lang === 'en' || b.lang === 'pl' ? b.lang : null;
    if (str(b.name, 200)) set.name = str(b.name, 200);
    if ('variantId' in b) {
      const v = typeof b.variantId === 'string' && b.variantId ? b.variantId : null;
      if (v && (await variantGame(v)) !== gameId) return c.json({ error: 'Not found' }, 404);
      set.variant_id = v;
    }
    const cols = Object.keys(set);
    if (cols.length) {
      await db.query(`update game_files set ${cols.map((col, i) => `${col} = $${i + 2}`).join(', ')} where id = $1`, [
        fid, ...cols.map((col) => set[col]),
      ]);
    }
    return c.json({ game: await gameJson(c, gameId) });
  });

  app.delete('/api/games/files/:fid', requireAdmin, async (c) => {
    const { rows } = await db.query<{ game_id: string }>('delete from game_files where id = $1 returning game_id', [c.req.param('fid')]);
    if (!rows.length) return c.json({ error: 'Not found' }, 404);
    return c.json({ game: await gameJson(c, rows[0].game_id) });
  });

  // ---------- dziennik testów (tylko admin) ----------

  app.get('/api/games/:id/tests', requireAdmin, async (c) => {
    const { rows } = await db.query<Record<string, unknown>>(
      `select id, variant_id, to_char(date, 'YYYY-MM-DD') as date, class_name, students_count, real_duration_min, actual_noise,
              questions_asked, what_broke, fix_next, play_again
       from game_tests where game_id = $1 order by date desc, created_at desc`,
      [c.req.param('id')],
    );
    return c.json({
      tests: rows.map((r) => ({
        id: r.id, variantId: r.variant_id, date: r.date, className: r.class_name, studentsCount: r.students_count,
        realDurationMin: r.real_duration_min, actualNoise: r.actual_noise, questionsAsked: r.questions_asked,
        whatBroke: r.what_broke, fixNext: r.fix_next, playAgain: r.play_again,
      })),
    });
  });

  app.post('/api/games/:id/tests', requireAdmin, async (c) => {
    const id = c.req.param('id');
    const { rows: g } = await db.query('select 1 from games where id = $1', [id]);
    if (!g.length) return c.json({ error: 'Not found' }, 404);
    const b = await c.req.json<Record<string, unknown>>();
    const date = typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10);
    const num = (v: unknown) => (typeof v === 'number' && v >= 0 && v < 10000 ? Math.round(v) : null);
    await db.query(
      `insert into game_tests (id, game_id, variant_id, owner_id, date, class_name, students_count, real_duration_min, actual_noise,
                               questions_asked, what_broke, fix_next, play_again)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        randomUUID(), id, str(b.variantId, 100) || null, user(c).id, date, str(b.className, 100) || null, num(b.studentsCount),
        num(b.realDurationMin), NOISES.has(b.actualNoise as string) ? b.actualNoise : null, str(b.questionsAsked) || null,
        str(b.whatBroke) || null, str(b.fixNext) || null, typeof b.playAgain === 'boolean' ? b.playAgain : null,
      ],
    );
    return c.json({ ok: true });
  });

  app.delete('/api/games/tests/:tid', requireAdmin, async (c) => {
    await db.query('delete from game_tests where id = $1', [c.req.param('tid')]);
    return c.json({ ok: true });
  });
}

/** Rola pliku zgadnięta z nazwy (np. "battleship-key.pdf" → klucz). Admin może ją zmienić. */
export function guessRole(name: string, mime: string) {
  const n = name.toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (/key|answers|odpowiedzi|klucz|rozwiazan/.test(n)) return 'key';
  if (/rules|zasady|instrukcj|instructions/.test(n)) return 'rules';
  if (/board|plansza/.test(n)) return 'board';
  if (/cards|karty|karteczki|deck/.test(n)) return 'cards';
  if (/script|skrypt|teacher|nauczyciel/.test(n)) return 'script';
  if (/preview|podglad|cover|okladka/.test(n) || mime.startsWith('image/')) return 'preview';
  return 'other';
}

export function guessLang(name: string) {
  const n = name.toLowerCase();
  if (/(^|[-_ .])(en|eng|english)([-_ .]|$)/.test(n)) return 'en';
  if (/(^|[-_ .])(pl|pol|polski)([-_ .]|$)/.test(n)) return 'pl';
  return null;
}
