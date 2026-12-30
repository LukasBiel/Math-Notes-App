/**
 * Strona klasy dla uczniów: publiczna (kto ma link, ten widzi; niewidoczna w wyszukiwarkach),
 * bez logowania. Treść: notatki opublikowane z notatnika + materiały dodane w panelu.
 *
 *   /site                 lista klas
 *   /site/<klasa>         działy i materiały klasy
 *   /site/f/<id>/<nazwa>  plik (PDF, karta pracy…)
 *
 * Panel (tylko zalogowani): /api/site/*
 */
import { randomUUID } from 'node:crypto';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { Db } from './db.ts';
import { ALLOWED_TYPES_TEXT, detectFileType } from './filetype.ts';

export const SITE_SCHEMA = `
create table if not exists site_sections (
  id text primary key,
  class_id text not null,
  name text not null,
  position double precision not null default 0
);

create table if not exists site_files (
  id text primary key,
  name text not null,
  mime text not null,
  size integer not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists site_items (
  id text primary key,
  class_id text not null,
  section_id text,
  kind text not null,
  title text not null,
  url text,
  file_id text,
  note_id text,
  hidden boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_items_class on site_items (class_id)
`;

const KINDS = new Set(['note', 'file', 'video', 'game', 'link']);
/** typ można zmienić tylko w obrębie grupy: plik PDF (notatka ↔ karta pracy) albo link (film ↔ gra ↔ link) */
const FILE_KINDS = new Set(['note', 'file']);
const MAX_FILE = 40 * 1024 * 1024;

interface ItemRow {
  id: string;
  class_id: string;
  section_id: string | null;
  kind: string;
  title: string;
  url: string | null;
  file_id: string | null;
  note_id: string | null;
  hidden: boolean;
  featured: boolean;
  position: number;
  created_at: Date | string;
  updated_at: Date | string;
  file_name?: string | null;
  file_size?: number | null;
  file_mime?: string | null;
}

interface SectionRow {
  id: string;
  class_id: string;
  name: string;
  position: number;
}

interface ClassInfo {
  id: string;
  owner: string;
  name: string;
  color: string;
  slug: string;
}

const ITEM_SELECT = `select i.*, f.name as file_name, f.size as file_size, f.mime as file_mime
  from site_items i left join site_files f on f.id = i.file_id`;

const itemJson = (r: ItemRow) => ({
  id: r.id,
  classId: r.class_id,
  sectionId: r.section_id,
  kind: r.kind,
  title: r.title,
  url: r.url,
  fileId: r.file_id,
  fileName: r.file_name ?? null,
  fileSize: r.file_size ?? null,
  noteId: r.note_id,
  hidden: r.hidden,
  featured: !!r.featured,
  position: Number(r.position),
  createdAt: new Date(r.created_at).getTime(),
  updatedAt: new Date(r.updated_at).getTime(),
});

/** „Klasa 7b” → „klasa-7b”, polskie znaki bez ogonków. */
export function slugify(s: string) {
  const map: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  return (
    s
      .toLowerCase()
      .replace(/[ąćęłńóśźż]/g, (c) => map[c])
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'class'
  );
}

/** ID filmu YouTube z dowolnej postaci linku. */
export function youtubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function registerSite(
  app: Hono<any>,
  db: Db,
  requireAdmin: MiddlewareHandler,
  opts: { siteHost: string },
) {
  /**
   * Klasy z notatnika (nazwa i kolor) – ze zsynchronizowanych rekordów; bez ownerId: wszystkich właścicieli.
   * Adres strony klasy (slug) zapisuje się przy pierwszym użyciu i potem się nie zmienia.
   */
  async function classes(ownerId?: string): Promise<ClassInfo[]> {
    const { rows } = await db.query<{ id: string; user_id: string; name: string | null; color: string | null }>(
      `select id, user_id, data->>'name' as name, data->>'color' as color from records
       where tbl = 'classes' and not deleted ${ownerId ? 'and user_id = $1' : ''}`,
      ownerId ? [ownerId] : [],
    );
    const list = rows
      .filter((r) => r.name)
      .map((r) => ({ id: r.id, owner: r.user_id, name: r.name!, color: r.color || '#4f7cff', slug: '' }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    const { rows: saved } = await db.query<{ class_id: string; slug: string }>('select class_id, slug from site_classes');
    const slugs = new Map(saved.map((r) => [r.class_id, r.slug]));
    const used = new Set(saved.map((r) => r.slug));
    for (const c of list) {
      let s = slugs.get(c.id);
      if (!s) {
        const base = slugify(c.name);
        s = base;
        for (let i = 2; used.has(s); i++) s = `${base}-${i}`;
        const { rows: ins } = await db.query<{ slug: string }>(
          'insert into site_classes (class_id, owner_id, slug) values ($1, $2, $3) on conflict do nothing returning slug',
          [c.id, c.owner, s],
        );
        if (!ins[0]) continue; // równoległe zapytanie zajęło ten adres – następnym razem
        used.add(s);
      }
      c.slug = s;
    }
    return list.filter((c) => c.slug);
  }

  async function sectionFor(owner: string, classId: string, name: string) {
    const n = name.trim() || 'Notes';
    const { rows } = await db.query<SectionRow>(
      'select * from site_sections where owner_id = $1 and class_id = $2 and lower(name) = lower($3)',
      [owner, classId, n],
    );
    if (rows[0]) return rows[0].id;
    const id = randomUUID();
    const { rows: mx } = await db.query<{ m: number | null }>('select max(position) as m from site_sections where class_id = $1', [classId]);
    await db.query('insert into site_sections (id, owner_id, class_id, name, position) values ($1, $2, $3, $4, $5)', [
      id, owner, classId, n, Number(mx[0]?.m ?? 0) + 1,
    ]);
    return id;
  }

  /** Czy klasa należy do tego użytkownika (zapisy tylko do własnych klas). */
  async function ownsClass(owner: string, classId: string) {
    const { rows } = await db.query("select 1 from records where user_id = $1 and tbl = 'classes' and id = $2", [owner, classId]);
    return rows.length > 0;
  }

  async function nextItemPos(classId: string) {
    const { rows } = await db.query<{ m: number | null }>('select max(position) as m from site_items where class_id = $1', [classId]);
    return Number(rows[0]?.m ?? 0) + 1;
  }

  /** Czyta plik i sprawdza jego typ po zawartości; null = typ niedozwolony. */
  async function readChecked(file: File) {
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = detectFileType(buf, file.name);
    return mime ? { buf, mime } : null;
  }

  async function saveFile(owner: string, name: string, f: { buf: Buffer; mime: string }) {
    const id = randomUUID();
    await db.query('insert into site_files (id, owner_id, name, mime, size, data) values ($1, $2, $3, $4, $5, $6)', [
      id, owner, name || 'file', f.mime, f.buf.length, f.buf,
    ]);
    return id;
  }

  const dropFile = (id: string | null) => (id ? db.query('delete from site_files where id = $1', [id]) : null);

  async function itemById(id: string, owner: string) {
    const { rows } = await db.query<ItemRow>(`${ITEM_SELECT} where i.id = $1 and i.owner_id = $2`, [id, owner]);
    return rows[0] ? itemJson(rows[0]) : null;
  }

  /** Zalogowany użytkownik (ustawiony przez requireAdmin). */
  const me = (c: Context) => (c.get('user') as { id: string }).id;

  // ---------- panel (API) – tylko admin, każdy widzi i zmienia tylko swoje ----------

  app.use('/api/site/*', requireAdmin);
  app.use('/api/site', requireAdmin);

  app.get('/api/site', async (c) => {
    const uid = me(c);
    const [cls, { rows: sections }, { rows: items }] = await Promise.all([
      classes(uid),
      db.query<SectionRow>('select * from site_sections where owner_id = $1 order by position', [uid]),
      db.query<ItemRow>(`${ITEM_SELECT} where i.owner_id = $1 order by i.position desc`, [uid]),
    ]);
    return c.json({
      classes: cls.map((k) => ({ id: k.id, slug: k.slug })),
      sections: sections.map((s) => ({ id: s.id, classId: s.class_id, name: s.name, position: Number(s.position) })),
      items: items.map(itemJson),
    });
  });

  /** Ręczna zmiana adresu strony klasy (/site/<slug>). */
  app.patch('/api/site/classes/:id', async (c) => {
    const uid = me(c);
    const classId = c.req.param('id');
    const { slug } = await c.req.json<{ slug: string }>();
    const s = slugify(slug ?? '');
    if (!(await ownsClass(uid, classId))) return c.json({ error: 'Not found' }, 404);
    await classes(uid); // upewnij się, że klasa ma zapisany adres
    const { rows: taken } = await db.query('select 1 from site_classes where slug = $1 and class_id <> $2', [s, classId]);
    if (taken.length) return c.json({ error: `The link "${s}" is already used by another class` }, 409);
    await db.query('update site_classes set slug = $2 where class_id = $1 and owner_id = $3', [classId, s, uid]);
    return c.json({ slug: s });
  });

  app.post('/api/site/sections', async (c) => {
    const { classId, name } = await c.req.json<{ classId: string; name: string }>();
    if (!classId || !name?.trim()) return c.json({ error: 'Missing name' }, 400);
    if (!(await ownsClass(me(c), classId))) return c.json({ error: 'Not found' }, 404);
    return c.json({ id: await sectionFor(me(c), classId, name) });
  });

  app.patch('/api/site/sections/:id', async (c) => {
    const b = await c.req.json<{ name?: string; position?: number }>();
    const key = [c.req.param('id'), me(c)];
    if (b.name?.trim()) await db.query('update site_sections set name = $3 where id = $1 and owner_id = $2', [...key, b.name.trim()]);
    if (typeof b.position === 'number') await db.query('update site_sections set position = $3 where id = $1 and owner_id = $2', [...key, b.position]);
    return c.json({ ok: true });
  });

  /** Usunięcie działu: materiały zostają, trafiają do „Other”. */
  app.delete('/api/site/sections/:id', async (c) => {
    const key = [c.req.param('id'), me(c)];
    await db.query('update site_items set section_id = null where section_id = $1 and owner_id = $2', key);
    await db.query('delete from site_sections where id = $1 and owner_id = $2', key);
    return c.json({ ok: true });
  });

  /** Link (wideo, gra, strona). */
  app.post('/api/site/items', async (c) => {
    const uid = me(c);
    const b = await c.req.json<{ classId: string; sectionId?: string | null; kind: string; title: string; url: string }>();
    if (!b.classId || !KINDS.has(b.kind) || !/^https?:\/\//i.test(b.url ?? '')) return c.json({ error: 'Invalid link' }, 400);
    if (!(await ownsClass(uid, b.classId))) return c.json({ error: 'Not found' }, 404);
    const id = randomUUID();
    await db.query(
      `insert into site_items (id, owner_id, class_id, section_id, kind, title, url, position) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, uid, b.classId, b.sectionId ?? null, b.kind, b.title?.trim() || b.url, b.url.trim(), await nextItemPos(b.classId)],
    );
    return c.json({ item: await itemById(id, uid) });
  });

  /** Plik (karta pracy, PDF, obrazek…). */
  app.post('/api/site/upload', bodyLimit({ maxSize: MAX_FILE + 1024 * 1024 }), async (c) => {
    const uid = me(c);
    const form = await c.req.formData();
    const file = form.get('file');
    const classId = String(form.get('classId') ?? '');
    const sectionId = String(form.get('sectionId') ?? '') || null;
    if (!(file instanceof File) || !classId) return c.json({ error: 'Missing file' }, 400);
    if (!(await ownsClass(uid, classId))) return c.json({ error: 'Not found' }, 404);
    if (file.size > MAX_FILE) return c.json({ error: 'File is too big (max 40 MB)' }, 400);
    const checked = await readChecked(file);
    if (!checked) return c.json({ error: `This file type is not allowed. Allowed: ${ALLOWED_TYPES_TEXT}` }, 400);
    const fileId = await saveFile(uid, file.name, checked);
    const id = randomUUID();
    const title = String(form.get('title') ?? '').trim() || file.name.replace(/\.[^.]+$/, '');
    await db.query(
      `insert into site_items (id, owner_id, class_id, section_id, kind, title, file_id, position) values ($1, $2, $3, $4, 'file', $5, $6, $7)`,
      [id, uid, classId, sectionId, title, fileId, await nextItemPos(classId)],
    );
    return c.json({ item: await itemById(id, uid) });
  });

  /** Notatka z notatnika: ta sama notatka = ten sam wpis, plik podmieniany. */
  app.post('/api/site/publish-note', bodyLimit({ maxSize: MAX_FILE + 1024 * 1024 }), async (c) => {
    const uid = me(c);
    const form = await c.req.formData();
    const file = form.get('file');
    const noteId = String(form.get('noteId') ?? '');
    const classId = String(form.get('classId') ?? '');
    const title = String(form.get('title') ?? '').trim() || 'Notes';
    const section = String(form.get('section') ?? '');
    if (!(file instanceof File) || !noteId || !classId) return c.json({ error: 'Missing data' }, 400);
    if (!(await ownsClass(uid, classId))) return c.json({ error: 'This class is not on the server yet – wait for sync and try again' }, 404);
    if (file.size > MAX_FILE) return c.json({ error: 'PDF is too big (max 40 MB)' }, 400);
    const checked = await readChecked(file);
    if (checked?.mime !== 'application/pdf') return c.json({ error: 'Not a PDF file' }, 400);
    const sectionId = await sectionFor(uid, classId, section);
    const fileId = await saveFile(uid, file.name, checked);
    const { rows } = await db.query<ItemRow>('select * from site_items where note_id = $1 and owner_id = $2', [noteId, uid]);
    let id: string;
    if (rows[0]) {
      id = rows[0].id;
      await db.query(
        `update site_items set class_id = $2, section_id = $3, title = $4, file_id = $5, updated_at = now() where id = $1`,
        [id, classId, sectionId, title, fileId],
      );
      await dropFile(rows[0].file_id);
    } else {
      id = randomUUID();
      await db.query(
        `insert into site_items (id, owner_id, class_id, section_id, kind, title, file_id, note_id, position)
         values ($1, $2, $3, $4, 'note', $5, $6, $7, $8)`,
        [id, uid, classId, sectionId, title, fileId, noteId, await nextItemPos(classId)],
      );
    }
    const cls = (await classes(uid)).find((k) => k.id === classId);
    return c.json({ item: await itemById(id, uid), sectionName: section.trim() || 'Notes', classSlug: cls?.slug ?? null });
  });

  app.patch('/api/site/items/:id', async (c) => {
    const id = c.req.param('id');
    const b = await c.req.json<{ title?: string; sectionId?: string | null; hidden?: boolean; featured?: boolean; position?: number; kind?: string; url?: string }>();
    const sets: string[] = [];
    const uid = me(c);
    const vals: unknown[] = [id, uid];
    const set = (col: string, v: unknown) => {
      vals.push(v);
      sets.push(`${col} = $${vals.length}`);
    };
    if (b.title?.trim()) set('title', b.title.trim());
    if (b.sectionId !== undefined) set('section_id', b.sectionId);
    if (typeof b.hidden === 'boolean') set('hidden', b.hidden);
    if (typeof b.featured === 'boolean') set('featured', b.featured);
    if (typeof b.position === 'number') set('position', b.position);
    if (b.kind && KINDS.has(b.kind)) {
      const { rows } = await db.query<{ kind: string }>('select kind from site_items where id = $1 and owner_id = $2', [id, uid]);
      if (rows[0] && FILE_KINDS.has(rows[0].kind) !== FILE_KINDS.has(b.kind)) return c.json({ error: 'A file cannot become a link (or the other way round)' }, 400);
      set('kind', b.kind);
    }
    if (b.url && /^https?:\/\//i.test(b.url)) set('url', b.url.trim());
    if (sets.length) await db.query(`update site_items set ${sets.join(', ')} where id = $1 and owner_id = $2`, vals);
    return c.json({ item: await itemById(id, uid) });
  });

  /**
   * Kopia wpisu na stronę innej klasy: ten sam dział (po nazwie, w razie potrzeby nowy), plik skopiowany,
   * żeby usunięcie w jednej klasie nie kasowało go w drugiej. Kopia notatki nie jest już powiązana z notatnikiem.
   */
  app.post('/api/site/items/:id/copy', async (c) => {
    const uid = me(c);
    const { classId } = await c.req.json<{ classId: string }>();
    const { rows } = await db.query<ItemRow>('select * from site_items where id = $1 and owner_id = $2', [c.req.param('id'), uid]);
    const src = rows[0];
    if (!src) return c.json({ error: 'Not found' }, 404);
    if (!classId || !(await ownsClass(uid, classId))) return c.json({ error: 'This class is not on the server yet – wait for sync and try again' }, 404);
    let sectionId: string | null = null;
    if (src.section_id) {
      const { rows: s } = await db.query<SectionRow>('select * from site_sections where id = $1', [src.section_id]);
      if (s[0]) sectionId = await sectionFor(uid, classId, s[0].name);
    }
    let fileId: string | null = null;
    if (src.file_id) {
      fileId = randomUUID();
      await db.query(
        'insert into site_files (id, owner_id, name, mime, size, data) select $1, $2, name, mime, size, data from site_files where id = $3',
        [fileId, uid, src.file_id],
      );
    }
    const id = randomUUID();
    await db.query(
      `insert into site_items (id, owner_id, class_id, section_id, kind, title, url, file_id, hidden, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, uid, classId, sectionId, src.kind, src.title, src.url, fileId, src.hidden, await nextItemPos(classId)],
    );
    return c.json({ item: await itemById(id, uid) });
  });

  app.delete('/api/site/items/:id', async (c) => {
    const { rows } = await db.query<ItemRow>('select * from site_items where id = $1 and owner_id = $2', [c.req.param('id'), me(c)]);
    if (rows[0]) {
      await db.query('delete from site_items where id = $1', [rows[0].id]);
      await dropFile(rows[0].file_id);
    }
    return c.json({ ok: true });
  });

  /** Tytuł i rodzaj dla wklejonego linku (YouTube → tytuł filmu, strona → <title>). */
  app.get('/api/site/link-info', async (c) => {
    const url = c.req.query('url') ?? '';
    if (!/^https?:\/\//i.test(url)) return c.json({ title: '', kind: 'link' });
    const yt = youtubeId(url);
    try {
      if (yt) {
        const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(4000) });
        const j = r.ok ? ((await r.json()) as { title?: string }) : {};
        return c.json({ title: j.title ?? '', kind: 'video' });
      }
      const r = await fetch(url, { signal: AbortSignal.timeout(4000), redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (link preview)' } });
      const kind = /vimeo\.com/i.test(url) ? 'video' : 'link';
      if (!(r.headers.get('content-type') ?? '').includes('html')) return c.json({ title: '', kind });
      const html = (await r.text()).slice(0, 300_000);
      const m = html.match(/<meta[^>]+property=["']og:title["'][^>]*content=["']([^"']+)/i) ?? html.match(/<title[^>]*>([^<]+)/i);
      const title = m ? decodeEntities(m[1]).trim() : '';
      return c.json({ title, kind });
    } catch {
      return c.json({ title: '', kind: yt ? 'video' : 'link' });
    }
  });

  // ---------- strona publiczna ----------

  /** Gdy strona idzie przez osobny adres (SITE_HOST, np. Netlify), linki są bez prefiksu /site. */
  /** Adres bez „www.” i portu – www.domena i domena traktujemy tak samo. */
  const bareHost = (h: string | undefined) => (h ?? '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '');
  const siteHost = bareHost(opts.siteHost);
  const onSiteHost = (c: Context) =>
    !!siteHost && [c.req.header('x-forwarded-host'), c.req.header('host')].some((h) => bareHost(h) === siteHost);
  const baseOf = (c: Context) => (onSiteHost(c) ? '' : '/site');

  const page = (c: Context, title: string, body: string, status = 200) => {
    c.header('X-Robots-Tag', 'noindex, nofollow');
    c.header('Cache-Control', 'no-cache');
    return c.html(
      `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' rx='6' fill='%231f5fd1'/><path d='M7 12h10M12 7v10' stroke='white' stroke-width='2.6' stroke-linecap='round'/></svg>">
<style>${CSS}</style></head><body>${body}</body></html>`,
      status as 200,
    );
  };

  app.get('/robots.txt', (c) => c.text('User-agent: *\nDisallow: /\n'));

  app.get('/site/f/:id/:name?', async (c) => {
    const { rows } = await db.query<{ name: string; mime: string; data: Uint8Array }>(
      'select name, mime, data from site_files where id = $1',
      [c.req.param('id')],
    );
    const f = rows[0];
    if (!f) return c.text('Not found', 404);
    // tylko bezpieczne typy otwierają się w przeglądarce; reszta (także stare pliki sprzed sprawdzania typu) – do pobrania
    const inline = /^(application\/pdf|image\/(png|jpeg|gif|webp)|video\/(mp4|webm))$/.test(f.mime);
    return c.body(Buffer.from(f.data), 200, {
      'Content-Type': f.mime,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      // nowa wersja pliku = nowe id, więc można trzymać w pamięci podręcznej
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  app.get('/site', async (c) => {
    const base = baseOf(c);
    const cls = await classes();
    const { rows } = await db.query<{ class_id: string; n: string; last: Date | string }>(
      `select class_id, count(*) as n, max(updated_at) as last from site_items where not hidden group by class_id`,
    );
    const stats = new Map(rows.map((r) => [r.class_id, r]));
    const visible = cls.filter((k) => stats.has(k.id));
    const tiles = visible
      .map((k) => {
        const s = stats.get(k.id)!;
        return `<a class="class-tile" href="${base}/${k.slug}" style="--c:${esc(k.color)}">
  <span class="class-name">${esc(k.name)}</span>
  <span class="class-meta">${Number(s.n)} item${Number(s.n) === 1 ? '' : 's'} · updated ${fmtDate(s.last)}</span>
</a>`;
      })
      .join('');
    return page(
      c,
      'Math – class materials',
      `<main class="wrap">
<header class="top"><h1>Math – class materials</h1><p class="sub">Pick your class.</p></header>
${tiles ? `<nav class="classes">${tiles}</nav>` : `<p class="empty">Nothing here yet.</p>`}
</main>`,
    );
  });

  app.get('/site/:slug', async (c) => {
    const base = baseOf(c);
    const cls = (await classes()).find((k) => k.slug === c.req.param('slug'));
    if (!cls) return page(c, 'Not found', `<main class="wrap"><p class="empty">This class page does not exist. <a href="${base || '/'}">All classes</a></p></main>`, 404);
    const [{ rows: sections }, { rows: items }] = await Promise.all([
      db.query<SectionRow>('select * from site_sections where class_id = $1 order by position', [cls.id]),
      db.query<ItemRow>(`${ITEM_SELECT} where i.class_id = $1 and not i.hidden order by i.position desc`, [cls.id]),
    ]);
    const known = new Set(sections.map((s) => s.id));
    const groups = [
      ...sections.map((s) => ({ name: s.name, items: items.filter((i) => i.section_id === s.id) })),
      { name: 'Other', items: items.filter((i) => !i.section_id || !known.has(i.section_id)) },
    ].filter((g) => g.items.length);

    // wyróżnione przez nauczyciela: na górze, w kolejności jak w działach
    const featured = items.filter((i) => i.featured);
    const week = Date.now() - 7 * 864e5;
    const newIds = new Set(items.filter((i) => +new Date(i.updated_at) > week).map((i) => i.id));

    const body = `<main class="wrap" style="--c:${esc(cls.color)}">
<header class="top">
  <a class="back" href="${base || '/'}">← All classes</a>
  <h1><span class="dot"></span>${esc(cls.name)}</h1>
</header>
${
  groups.length
    ? `${
        featured.length
          ? `<section class="focus"><h2>⭐ Now</h2><ul class="items">${featured.map((i) => itemHtml(i, base, newIds)).join('')}</ul></section>`
          : ''
      }
${
  groups.length > 1
    ? `<nav class="toc">${groups.map((g, i) => `<a href="#s${i}">${esc(g.name)} <span>${g.items.length}</span></a>`).join('')}</nav>`
    : ''
}
${groups
  .map(
    (g, i) => `<section class="sec" id="s${i}"><h2>${esc(g.name)}</h2><ul class="items">${g.items.map((it) => itemHtml(it, base, newIds)).join('')}</ul></section>`,
  )
  .join('')}`
    : '<p class="empty">Nothing here yet.</p>'
}
</main>`;
    return page(c, `${cls.name} – Math`, body);
  });

  // osobny adres strony (np. przez Netlify): wszystko poza API idzie na /site
  if (siteHost) {
    app.use('*', async (c, next) => {
      const host = bareHost(c.req.header('x-forwarded-host') ?? c.req.header('host'));
      const p = new URL(c.req.url).pathname;
      if (host === siteHost && !p.startsWith('/site') && !p.startsWith('/api') && !p.startsWith('/play/') && p !== '/robots.txt') {
        const u = new URL(c.req.url);
        u.pathname = '/site' + (p === '/' ? '' : p);
        return app.fetch(new Request(u, c.req.raw), c.env);
      }
      await next();
    });
  }
}

function itemHtml(i: ItemRow, base: string, newIds: Set<string>) {
  const yt = i.url ? youtubeId(i.url) : null;
  const href = i.file_id
    ? `${base}/f/${i.file_id}/${encodeURIComponent(i.file_name ?? 'file')}`
    : (i.kind === 'game' && ownGamePath(i.url)) || i.url || '#';
  const icon = ICONS[i.kind] ?? ICONS.link;
  const meta =
    i.kind === 'note' ? 'Notes (PDF)'
    : i.kind === 'file' ? fileLabel(i.file_name, i.file_mime, i.file_size)
    : i.kind === 'video' ? 'Video'
    : i.kind === 'game' ? 'Game'
    : hostOf(i.url);
  const fresh = newIds.has(i.id) ? '<span class="new">new</span>' : '';
  return `<li><a class="item kind-${esc(i.kind)}" href="${esc(href)}" target="_blank" rel="noopener">
${yt ? `<img class="thumb" loading="lazy" alt="" src="https://i.ytimg.com/vi/${yt}/mqdefault.jpg">` : `<span class="ic">${icon}</span>`}
<span class="txt"><span class="t">${i.featured ? '<span class="star" title="Now">⭐</span>' : ''}${esc(i.title)}${fresh}</span><span class="m">${esc(meta)} · ${fmtDate(i.updated_at)}</span></span>
</a></li>`;
}

/** Gra z naszego /play/… – link względny, żeby działał pod każdym adresem (stary sslip.io, nowa domena). */
const ownGamePath = (u: string | null) => {
  try {
    const x = new URL(u ?? '');
    return x.pathname.startsWith('/play/') ? x.pathname + x.search : null;
  } catch {
    return null;
  }
};

const fmtDate = (d: Date | string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const hostOf = (u: string | null) => {
  try {
    return new URL(u ?? '').hostname.replace(/^www\./, '');
  } catch {
    return 'Link';
  }
};

function fileLabel(name?: string | null, mime?: string | null, size?: number | null) {
  const ext = (name?.match(/\.([a-z0-9]+)$/i)?.[1] ?? mime?.split('/')[1] ?? 'file').toUpperCase();
  const mb = size ? (size > 1e6 ? `${(size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1e3))} KB`) : '';
  return `Worksheet (${ext}${mb ? ', ' + mb : ''})`;
}

function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const ICONS: Record<string, string> = {
  note: svg('<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
  file: svg('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  video: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>'),
  game: svg('<rect x="2.5" y="7" width="19" height="11" rx="4"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="17.5" cy="13.5" r=".6"/>'),
  link: svg('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'),
};

const CSS = `
:root{--ink:#1d2433;--muted:#6b7385;--line:#e2e6ee;--bg:#f5f7fb;--card:#fff;--c:#1f5fd1;color-scheme:light}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,"Segoe UI",sans-serif}
a{color:inherit}
.wrap{max-width:820px;margin:0 auto;padding:28px 16px 64px}
.top h1{margin:6px 0 4px;font-size:30px;display:flex;align-items:center;gap:12px}
.sub{margin:0;color:var(--muted)}
.back{color:var(--muted);text-decoration:none;font-size:14px}
.back:hover{color:var(--ink)}
.dot{width:14px;height:14px;border-radius:50%;background:var(--c);flex:none}
.empty{color:var(--muted);margin-top:32px}
.classes{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:24px}
.class-tile{display:flex;flex-direction:column;gap:4px;padding:18px;border-radius:14px;background:var(--card);border:1px solid var(--line);border-top:5px solid var(--c);text-decoration:none;transition:transform .1s}
.class-tile:hover{transform:translateY(-2px)}
.class-name{font-size:24px;font-weight:700}
.class-meta{font-size:13px;color:var(--muted)}
.toc{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 4px}
.toc a{padding:6px 12px;border-radius:99px;background:var(--card);border:1px solid var(--line);text-decoration:none;font-size:14px}
.toc a span{color:var(--muted);margin-left:2px}
.sec{margin-top:26px;scroll-margin-top:12px}
.focus{margin-top:22px;padding:14px 14px 16px;border-radius:16px;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 8%,#fff)}
.focus h2{color:var(--c);font-size:17px}
.focus .item{border-color:color-mix(in srgb,var(--c) 45%,var(--line))}
.focus .star{display:none}
.star{margin-right:6px;font-size:13px;vertical-align:1px}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);margin:0 0 10px}
.items{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.item{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:12px;background:var(--card);border:1px solid var(--line);text-decoration:none;min-height:64px}
.item:hover{border-color:var(--c)}
.ic{flex:none;width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,transparent);color:var(--c)}
.kind-video .ic{color:#d1302f;background:#d1302f1f}.kind-game .ic{color:#1f9d55;background:#1f9d551f}.kind-file .ic{color:#e07b00;background:#e07b001f}
.kind-note .ic{color:#4f46e5;background:#4f46e51a}
.kind-note{border-left:4px solid #4f46e5;background:#f7f7ff}.kind-file{border-left:4px solid #e07b00}
.thumb{flex:none;width:96px;height:54px;border-radius:8px;object-fit:cover;background:var(--line)}
.txt{display:flex;flex-direction:column;min-width:0}
.t{font-weight:600;overflow-wrap:anywhere}
.m{font-size:13px;color:var(--muted)}
.new{margin-left:8px;padding:1px 7px;border-radius:99px;background:var(--c);color:#fff;font-size:11px;font-weight:700;vertical-align:2px}
`;
