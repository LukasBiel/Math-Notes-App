import Dexie, { type Table } from 'dexie';
import type { Camera, El } from '../engine/types';

export type NoteKind = 'lesson' | 'review' | 'testReview' | 'exercises' | 'quiz' | 'homework' | 'notes';

/** Pola synchronizacji – ustawiane automatycznie przez hooki w sync.ts. */
export interface SyncFields {
  /** 1 = zmiana jeszcze nie wysłana na serwer */
  _dirty?: number;
  /** czas ostatniej zmiany (wygrywa nowszy) */
  _ts?: number;
}

export interface ClassGroup extends SyncFields {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  /** poziom klasy (Year), np. "level:year-8" */
  levelId?: string | null;
  /** rok szkolny, np. "2026/27" */
  schoolYear?: string;
}

export interface NoteMeta extends SyncFields {
  id: string;
  title: string;
  /** true = nazwa generowana automatycznie (typ – temat · data), aktualizuje się przy zmianie typu/tematu */
  autoTitle: boolean;
  classId: string | null;
  /** nazwa tematu do wyświetlania (stare notatki: dawny wolny tekst) */
  topic: string;
  /** temat z listy (Settings → Topics); brak = stara notatka albo bez tematu */
  topicId?: string | null;
  /** Year klasy w chwili utworzenia notatki / przypisania klasy – nie zmienia się, gdy klasa „awansuje” */
  levelId?: string | null;
  /** rok szkolny, np. "2026/27" – zapisany razem z levelId */
  schoolYear?: string;
  kind: NoteKind;
  createdAt: number;
  updatedAt: number;
  openedAt: number;
  deletedAt: number | null;
  count: number;
  /** utworzona przez aplikację (np. przy pierwszym starcie), nie przez użytkownika – pusta znika sama */
  scratch?: boolean;
  cam?: Camera;
}

export interface NoteDoc extends SyncFields {
  noteId: string;
  elements: El[];
}

export interface ImageRec extends SyncFields {
  id: string;
  dataUrl: string;
}

export type TopicArea = 'number' | 'algebra' | 'geometry' | 'statistics' | 'other';

/** Temat (np. "Adding fractions"). Lista startowa jest w kodzie (catalog.ts), własne tematy dopisuje nauczyciel. */
export interface Topic extends SyncFields {
  id: string;
  slug: string;
  nameEn: string;
  namePl: string;
  area: TopicArea;
  relatedIds: string[];
  sortOrder: number;
  /** z listy startowej (nie da się usunąć, można ukryć) */
  builtin?: boolean;
  hidden?: boolean;
}

/** Poziom = angielski Year (np. "Year 7"). */
export interface Level extends SyncFields {
  id: string;
  nameEn: string;
  namePl: string;
  sortOrder: number;
  builtin?: boolean;
  hidden?: boolean;
}

export type SyncTable = 'classes' | 'notes' | 'docs' | 'images' | 'topics' | 'levels';

/** Ślad po trwałym usunięciu – żeby usunięcie dotarło na serwer. */
export interface Tombstone {
  key: string;
  tbl: SyncTable;
  id: string;
  ts: number;
}

class NotebookDB extends Dexie {
  classes!: Table<ClassGroup, string>;
  notes!: Table<NoteMeta, string>;
  docs!: Table<NoteDoc, string>;
  tombstones!: Table<Tombstone, string>;
  images!: Table<ImageRec, string>;
  kv!: Table<{ key: string; value: unknown }, string>;
  topics!: Table<Topic, string>;
  levels!: Table<Level, string>;

  constructor() {
    super('notatnik');
    this.version(1).stores({
      classes: 'id',
      notes: 'id, classId, updatedAt',
      docs: 'noteId',
    });
    this.version(2).stores({
      classes: 'id, _dirty',
      notes: 'id, classId, updatedAt, _dirty',
      docs: 'noteId, _dirty',
      tombstones: 'key',
      kv: 'key',
    });
    this.version(3).stores({ images: 'id, _dirty' });
    this.version(4).stores({ topics: 'id, _dirty', levels: 'id, _dirty' });
  }
}

export const db = new NotebookDB();

export async function tomb(tbl: SyncTable, id: string) {
  await db.tombstones.put({ key: `${tbl}:${id}`, tbl, id, ts: Date.now() });
}
