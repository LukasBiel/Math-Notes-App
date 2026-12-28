/**
 * Cofnięcie jednej migracji: npm run migrate:down -- 001_roles_and_owners
 * Najpierw zrób kopię bazy (BACKUP.md). Uwaga: przy następnym starcie serwera migracja wykona się znowu,
 * chyba że usuniesz jej plik .sql.
 */
import { existsSync } from 'node:fs';
import { openDb, migrateDown } from './db.ts';

if (existsSync('.env')) process.loadEnvFile('.env');
const id = process.argv[2];
if (!id) {
  console.error('Usage: npm run migrate:down -- <migration id, e.g. 001_roles_and_owners>');
  process.exit(1);
}
const db = await openDb({ migrate: false });
await migrateDown(db, id);
console.log('[db] reverted', id);
process.exit(0);
