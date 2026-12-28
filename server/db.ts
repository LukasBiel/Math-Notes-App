/**
 * Postgres: produkcyjnie przez DATABASE_URL (pg), lokalnie bez konfiguracji – PGlite (Postgres w procesie).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { SITE_SCHEMA } from './site.ts';

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  /** Kilka poleceń SQL naraz (bez parametrów) – do migracji. */
  exec(sql: string): Promise<unknown>;
}

const SCHEMA = `
create table if not exists users (
  id text primary key,
  email text unique not null,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token text primary key,
  user_id text not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create sequence if not exists records_rev;

-- wszystkie dane notatnika: klasy, notatki, treść notatek – jako dokumenty jsonb
create table if not exists records (
  user_id text not null references users(id) on delete cascade,
  tbl text not null,
  id text not null,
  data jsonb,
  ts bigint not null,
  deleted boolean not null default false,
  rev bigint not null default nextval('records_rev'),
  primary key (user_id, tbl, id)
);

create index if not exists records_user_rev on records (user_id, rev);
`;

export async function openDb(opts: { migrate?: boolean } = {}): Promise<Db> {
  let db: Db;
  const url = process.env.DATABASE_URL;
  if (!url && process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is required in production');
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    db = {
      query: (sql, params) => pool.query(sql, params as unknown[]) as never,
      // kilka poleceń na jednym połączeniu; po błędzie wycofanie, żeby połączenie wróciło do puli czyste
      exec: async (sql) => {
        const client = await pool.connect();
        try {
          return await client.query(sql);
        } catch (e) {
          await client.query('rollback').catch(() => {});
          throw e;
        } finally {
          client.release();
        }
      },
    };
    console.log('[db] postgres');
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR ?? './.data/pglite';
    const { mkdirSync } = await import('node:fs');
    mkdirSync(dir, { recursive: true });
    const lite = new PGlite(dir);
    db = { query: (sql, params) => lite.query(sql, params as unknown[]) as never, exec: (sql) => lite.exec(sql).catch(async (e) => {
      await lite.exec('rollback').catch(() => {});
      throw e;
    }) };
    console.log('[db] PGlite (local dev) in', dir);
  }
  for (const stmt of (SCHEMA + ';' + SITE_SCHEMA).split(';').map((s) => s.trim()).filter(Boolean)) {
    await db.query(stmt);
  }
  if (opts.migrate !== false) await migrate(db);
  return db;
}

const MIGRATIONS_DIR = new URL('./migrations/', import.meta.url);

/**
 * Zmiany w istniejących tabelach: pliki server/migrations/NNN_nazwa.sql, wykonywane po kolei, każdy raz.
 * Plik NNN_nazwa.down.sql cofa zmianę – uruchamiany ręcznie (npm run migrate:down -- NNN_nazwa).
 */
async function migrate(db: Db) {
  await db.query('create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.query<{ id: string }>('select id from schema_migrations')).rows.map((r) => r.id));
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => /^\d+_.+\.sql$/.test(f) && !f.endsWith('.down.sql')).sort();
  for (const f of files) {
    const id = f.replace(/\.sql$/, '');
    if (done.has(id)) continue;
    const sql = readFileSync(new URL(f, MIGRATIONS_DIR), 'utf8');
    // całość w jednej transakcji: albo cała migracja, albo nic
    await db.exec(`begin;\n${sql}\n;insert into schema_migrations (id) values ('${id}');\ncommit;`);
    console.log('[db] migration', id);
  }
}

export async function migrateDown(db: Db, id: string) {
  const sql = readFileSync(new URL(`${id}.down.sql`, MIGRATIONS_DIR), 'utf8');
  await db.exec(`begin;\n${sql}\n;delete from schema_migrations where id = '${id.replace(/'/g, '')}';\ncommit;`);
}
