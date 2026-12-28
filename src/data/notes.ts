import type { Camera, El } from '../engine/types';
import { useUI } from '../ui/store';
import { currentSchoolYear, guessLevelId, seedCatalog } from './catalog';
import { db, tomb, type ClassGroup, type NoteKind, type NoteMeta } from './db';

export const KINDS: { id: NoteKind; label: string; icon: string }[] = [
  { id: 'lesson', label: 'Lesson', icon: '📘' },
  { id: 'review', label: 'Review', icon: '🔁' },
  { id: 'testReview', label: 'Test review', icon: '📝' },
  { id: 'exercises', label: 'Exercises', icon: '✏️' },
  { id: 'quiz', label: 'Quiz', icon: '⚡' },
  { id: 'homework', label: 'Homework', icon: '🏠' },
  { id: 'notes', label: 'Notes', icon: '🗒️' },
];

export const kindInfo = (k: NoteKind) => KINDS.find((x) => x.id === k) ?? KINDS[0];

const CLASS_COLORS = ['#4f7cff', '#ff8a3d', '#2bb673', '#e5484d', '#8e6cf0', '#00a3bf', '#d4a017', '#e86fb0'];

const TRASH_DAYS = 30;

export const shortDate = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function relDate(t: number) {
  const d = new Date(t);
  const today = new Date();
  const yest = new Date(Date.now() - 864e5);
  if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === yest.toDateString()) return 'yesterday';
  return shortDate(t);
}

export function makeTitle(kind: NoteKind, topic: string, createdAt: number) {
  const t = topic.trim();
  return `${kindInfo(kind).label}${t ? ' – ' + t : ''} · ${shortDate(createdAt)}`;
}

const uid = () => crypto.randomUUID();

export function sortClasses(cs: ClassGroup[]) {
  return [...cs].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
}

// ---------- notatki ----------

export interface NewNoteOpts {
  classId?: string | null;
  kind?: NoteKind;
  topic?: string;
  /** temat z listy; nazwa (topic) bierze się wtedy z tematu */
  topicId?: string | null;
  title?: string;
  /** notatka „zastępcza” tworzona przez aplikację – pusta znika przy przejściu do innej */
  scratch?: boolean;
}

export async function createNote(opts: NewNoteOpts = {}) {
  const ui = useUI.getState();
  const now = Date.now();
  const classId = opts.classId !== undefined ? opts.classId : ui.lastClassId;
  const kind = opts.kind ?? ui.lastKind;
  const t = await resolveTopic(opts.topicId, opts.topic);
  const title = opts.title?.trim();
  const cls = classId ? await db.classes.get(classId) : undefined;
  const note: NoteMeta = {
    id: uid(),
    title: title || makeTitle(kind, t.topic, now),
    autoTitle: !title,
    classId: cls ? cls.id : null,
    topic: t.topic,
    topicId: t.topicId,
    ...levelSnapshot(cls),
    kind,
    createdAt: now,
    updatedAt: now,
    openedAt: now,
    deletedAt: null,
    count: 0,
    ...(opts.scratch ? { scratch: true } : {}),
  };
  await db.transaction('rw', db.notes, db.docs, async () => {
    await db.notes.add(note);
    await db.docs.add({ noteId: note.id, elements: [] });
  });
  useUI.setState({ lastClassId: note.classId, lastKind: kind });
  await openNote(note.id);
  return note;
}

export async function openNote(id: string) {
  const ui = useUI.getState();
  const prev = ui.currentNoteId;
  if (prev === id) return;
  // pusta notatka z automatyczną nazwą znika sama – nie zaśmieca listy
  // tylko notatka utworzona przez aplikację – te dodane przez użytkownika zostają, nawet puste
  if (prev && ui.boardCount === 0) {
    const p = await db.notes.get(prev);
    if (p && p.scratch && p.autoTitle && !p.deletedAt) await purgeNote(prev);
  }
  await db.notes.update(id, { openedAt: Date.now() });
  useUI.setState({ currentNoteId: id, boardCount: -1 });
}

export async function updateNote(id: string, patch: Partial<Pick<NoteMeta, 'classId' | 'topic' | 'topicId' | 'kind'>>) {
  const n = await db.notes.get(id);
  if (!n) return;
  const next = { ...n, ...patch, scratch: false }; // użyta świadomie – już nie znika sama
  if (patch.topic !== undefined || patch.topicId !== undefined) Object.assign(next, await resolveTopic(patch.topicId, patch.topic));
  // zmiana klasy = nowy Year i rok szkolny z tej klasy
  if (patch.classId !== undefined && patch.classId !== n.classId) {
    Object.assign(next, levelSnapshot(patch.classId ? await db.classes.get(patch.classId) : undefined));
  }
  if (next.autoTitle) next.title = makeTitle(next.kind, next.topic, next.createdAt);
  await db.notes.put(next);
  if (patch.classId !== undefined) useUI.setState({ lastClassId: patch.classId });
  if (patch.kind) useUI.setState({ lastKind: patch.kind });
}

/** Nowa nazwa tematu z listy – także w notatkach z tym tematem (i ich automatycznych tytułach). */
export async function renameTopic(id: string, patch: { nameEn?: string; namePl?: string }) {
  await db.topics.update(id, patch);
  if (!patch.nameEn) return;
  const notes = await db.notes.filter((n) => n.topicId === id).toArray();
  for (const n of notes) {
    await db.notes.update(n.id, {
      topic: patch.nameEn,
      ...(n.autoTitle ? { title: makeTitle(n.kind, patch.nameEn, n.createdAt) } : {}),
    });
  }
}

/** Year i rok szkolny z klasy – zapisywane w notatce (bez klasy: tylko rok szkolny). */
export function levelSnapshot(cls: ClassGroup | undefined): Pick<NoteMeta, 'levelId' | 'schoolYear'> {
  return { levelId: cls?.levelId ?? null, schoolYear: cls?.schoolYear || currentSchoolYear() };
}

/**
 * Temat notatki: z listy (topicId) albo z tekstu – tekst pasujący do tematu z listy dostaje jego id.
 */
async function resolveTopic(topicId: string | null | undefined, text: string | undefined) {
  if (topicId) {
    const t = await db.topics.get(topicId);
    if (t) return { topicId: t.id, topic: t.nameEn };
  }
  const name = (text ?? '').trim();
  if (!name) return { topicId: null, topic: '' };
  const key = name.toLowerCase();
  const match = (await db.topics.toArray()).find((t) => t.nameEn.toLowerCase() === key || t.namePl.toLowerCase() === key);
  return match ? { topicId: match.id, topic: match.nameEn } : { topicId: null, topic: name };
}

export async function renameNote(id: string, title: string) {
  const n = await db.notes.get(id);
  if (!n) return;
  const t = title.trim();
  await db.notes.update(id, t ? { title: t, autoTitle: false, scratch: false } : { autoTitle: true, title: makeTitle(n.kind, n.topic, n.createdAt) });
}

export async function saveNoteContent(id: string, elements: El[], cam: Camera, contentChanged: boolean) {
  await db.transaction('rw', db.notes, db.docs, async () => {
    if (!(await db.notes.get(id))) return;
    if (contentChanged) {
      await db.docs.put({ noteId: id, elements });
      await db.notes.update(id, { cam, updatedAt: Date.now(), count: elements.length });
    } else {
      await db.notes.update(id, { cam });
    }
  });
}

export async function duplicateNote(id: string) {
  const [n, d] = await Promise.all([db.notes.get(id), db.docs.get(id)]);
  if (!n) return;
  const now = Date.now();
  const copy: NoteMeta = {
    ...n,
    id: uid(),
    title: n.autoTitle ? makeTitle(n.kind, n.topic, now) : n.title + ' (copy)',
    createdAt: now,
    updatedAt: now,
    openedAt: now,
    deletedAt: null,
    scratch: false,
  };
  await db.transaction('rw', db.notes, db.docs, async () => {
    await db.notes.add(copy);
    await db.docs.add({ noteId: copy.id, elements: structuredClone(d?.elements ?? []) });
  });
  await openNote(copy.id);
}

/**
 * „Copy as new” z trybu lekcji: kopia treści dla wybranej klasy.
 * Year i rok szkolny bierze z tej klasy (nie ze starej notatki), data i nazwa są nowe.
 */
export async function copyNoteAsNew(id: string, classId: string | null) {
  const [n, d] = await Promise.all([db.notes.get(id), db.docs.get(id)]);
  if (!n) return;
  const cls = classId ? await db.classes.get(classId) : undefined;
  const now = Date.now();
  const copy: NoteMeta = {
    ...n,
    id: uid(),
    classId: cls ? cls.id : null,
    ...levelSnapshot(cls),
    title: n.autoTitle ? makeTitle(n.kind, n.topic, now) : n.title + " (copy)",
    createdAt: now,
    updatedAt: now,
    openedAt: now,
    deletedAt: null,
    scratch: false,
  };
  await db.transaction("rw", db.notes, db.docs, async () => {
    await db.notes.add(copy);
    await db.docs.add({ noteId: copy.id, elements: structuredClone(d?.elements ?? []) });
  });
  useUI.setState({ lastClassId: copy.classId });
  await openNote(copy.id);
  return copy;
}

export async function trashNote(id: string) {
  await db.notes.update(id, { deletedAt: Date.now() });
  if (useUI.getState().currentNoteId === id) await openFallback(id);
  showToast('Note moved to trash', async () => {
    await db.notes.update(id, { deletedAt: null });
    await openNote(id);
  });
}

export async function restoreNote(id: string) {
  await db.notes.update(id, { deletedAt: null });
}

export async function purgeNote(id: string) {
  await db.transaction('rw', db.notes, db.docs, db.tombstones, async () => {
    await db.notes.delete(id);
    await db.docs.delete(id);
    await tomb('notes', id);
    await tomb('docs', id);
  });
}

export async function emptyTrash() {
  const trashed = (await db.notes.toArray()).filter((n) => n.deletedAt);
  for (const n of trashed) await purgeNote(n.id);
}

/** Otwiera ostatnią inną notatkę albo tworzy nową. */
export async function openFallback(exceptId: string) {
  const rest = (await db.notes.toArray()).filter((n) => !n.deletedAt && n.id !== exceptId);
  rest.sort((a, b) => b.openedAt - a.openedAt);
  useUI.setState({ boardCount: -1 }); // nie kasuj właśnie usuniętej notatki
  if (rest[0]) await openNote(rest[0].id);
  else await createNote({ classId: null, scratch: true });
}

// ---------- klasy ----------

export async function addClasses(input: string) {
  const names = input.split(',').map((s) => s.trim()).filter(Boolean);
  const existing = await db.classes.toArray();
  let last: ClassGroup | null = null;
  for (const name of names) {
    if (existing.some((c) => c.name.toLowerCase() === name.toLowerCase())) continue;
    const used = new Set(existing.map((c) => c.color));
    const color = CLASS_COLORS.find((c) => !used.has(c)) ?? CLASS_COLORS[existing.length % CLASS_COLORS.length];
    last = { id: uid(), name, color, createdAt: Date.now(), levelId: guessLevelId(name), schoolYear: currentSchoolYear() };
    existing.push(last);
    await db.classes.add(last);
  }
  return last;
}

export async function renameClass(id: string, name: string) {
  if (name.trim()) await db.classes.update(id, { name: name.trim() });
}

/** Poziom klasy (Year); przy pierwszym ustawieniu dopisuje też bieżący rok szkolny. */
export async function setClassLevel(id: string, levelId: string | null) {
  const cls = await db.classes.get(id);
  if (!cls) return;
  await db.classes.update(id, { levelId, schoolYear: cls.schoolYear || currentSchoolYear() });
}

export async function setClassSchoolYear(id: string, schoolYear: string) {
  await db.classes.update(id, { schoolYear: schoolYear.trim() });
}

export async function setClassColor(id: string, color: string) {
  await db.classes.update(id, { color });
}

export async function deleteClass(id: string) {
  const cls = await db.classes.get(id);
  if (!cls) return;
  const notes = await db.notes.where('classId').equals(id).toArray();
  await db.transaction('rw', db.classes, db.notes, db.tombstones, async () => {
    await db.classes.delete(id);
    await tomb('classes', id);
    for (const n of notes) await db.notes.update(n.id, { classId: null });
  });
  if (useUI.getState().lastClassId === id) useUI.setState({ lastClassId: null });
  showToast(`Class “${cls.name}” deleted – notes moved to Unsorted`, async () => {
    await db.transaction('rw', db.classes, db.notes, async () => {
      await db.classes.add(cls);
      for (const n of notes) await db.notes.update(n.id, { classId: id });
    });
  });
}

export { CLASS_COLORS };

// ---------- start aplikacji ----------

export async function bootstrap() {
  await seedCatalog();

  // przeniesienie notatki z etapu 1 (localStorage)
  const old = localStorage.getItem('notatnik:v0:doc');
  if (old) {
    try {
      const data = JSON.parse(old);
      if (Array.isArray(data.doc) && data.doc.length) {
        const now = Date.now();
        const id = uid();
        await db.transaction('rw', db.notes, db.docs, async () => {
          await db.notes.add({
            id, title: 'First note', autoTitle: false, classId: null, topic: '', kind: 'notes',
            createdAt: now, updatedAt: now, openedAt: now, deletedAt: null, count: data.doc.length, cam: data.cam,
          });
          await db.docs.add({ noteId: id, elements: data.doc });
        });
        useUI.setState({ currentNoteId: id });
      }
    } catch {
      /* ignorujemy uszkodzony stary zapis */
    }
    localStorage.removeItem('notatnik:v0:doc');
  }

  const all = await db.notes.toArray();
  const limit = Date.now() - TRASH_DAYS * 864e5;
  for (const n of all) if (n.deletedAt && n.deletedAt < limit) await purgeNote(n.id);

  const cur = useUI.getState().currentNoteId;
  const curNote = cur ? await db.notes.get(cur) : undefined;
  if (curNote && !curNote.deletedAt) {
    useUI.setState({ boardCount: -1 });
    return;
  }
  useUI.setState({ currentNoteId: null });
  await openFallback('');
}

// ---------- toast ----------

let toastTimer = 0;
export function showToast(text: string, undo?: () => void | Promise<void>) {
  clearTimeout(toastTimer);
  useUI.setState({ toast: { text, undo, id: Date.now() } });
  toastTimer = window.setTimeout(() => useUI.setState({ toast: null }), 6000);
}
