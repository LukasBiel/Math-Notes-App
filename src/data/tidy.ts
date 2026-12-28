/**
 * Porządkowanie starych notatek (sprzed listy tematów i Years).
 *
 * - stary temat (wolny tekst) o nazwie dokładnie takiej jak temat z listy → przypisywany sam przy starcie
 * - pozostałe stare tematy → do potwierdzenia na liście "To tidy up"
 * - Year i rok szkolny starych notatek → podpowiedź z klasy i daty utworzenia, zapis dopiero po kliknięciu
 */
import { addTopic, currentSchoolYear } from './catalog';
import { db, type ClassGroup, type NoteMeta, type Topic } from './db';
import { makeTitle } from './notes';

/** Stara notatka z tematem jako wolny tekst (topicId nigdy nie ustawione). */
export const hasOldTopic = (n: NoteMeta) => !!n.topic && n.topicId === undefined;
/** Notatka sprzed zapisywania Year i roku szkolnego. */
export const needsYear = (n: NoteMeta) => n.schoolYear === undefined;
/** Notatka z treścią, ale bez tematu. */
export const needsTopic = (n: NoteMeta) => !n.topic && n.count > 0;

export const isTidyCandidate = (n: NoteMeta) => !n.deletedAt && (hasOldTopic(n) || needsYear(n) || needsTopic(n));

const key = (s: string) => s.trim().toLowerCase();

/** Przy starcie: stare tematy o dokładnie tej samej nazwie co temat z listy dostają jego id. */
export async function autoMatchTopics() {
  const topics = await db.topics.toArray();
  const byName = new Map<string, Topic>();
  for (const t of topics) for (const n of [t.nameEn, t.namePl]) if (n) byName.set(key(n), t);
  const notes = (await db.notes.toArray()).filter(hasOldTopic);
  for (const n of notes) {
    const t = byName.get(key(n.topic));
    if (t) await setNoteTopic(n, t);
  }
}

async function setNoteTopic(n: NoteMeta, t: { id: string; nameEn: string } | null, text?: string) {
  const topic = t ? t.nameEn : (text ?? n.topic);
  await db.notes.update(n.id, {
    topicId: t ? t.id : null,
    topic,
    ...(n.autoTitle ? { title: makeTitle(n.kind, topic, n.createdAt) } : {}),
  });
}

// ---------- podpowiedzi ----------

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !['and', 'the', 'of', 'with'].includes(w))
    .map((w) => w.replace(/(ies)$/, 'y').replace(/s$/, ''));

/** Najbardziej podobny temat z listy (wspólne słowa), albo null. */
export function suggestTopic(text: string, topics: Topic[]): Topic | null {
  const ws = new Set(words(text));
  let best: Topic | null = null;
  let bestScore = 0;
  for (const t of topics) {
    if (t.hidden) continue;
    const tw = new Set([...words(t.nameEn), ...words(t.namePl)]);
    const common = [...ws].filter((w) => tw.has(w)).length;
    if (!common) continue;
    const score = common / Math.max(ws.size, 1) - tw.size * 0.01; // przy remisie krótsza nazwa
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export type TopicChoice = { kind: 'topic'; topicId: string } | { kind: 'new' } | { kind: 'keep' };

/** Zastosuj wybór dla wszystkich notatek ze starym tematem `text`. */
export async function applyOldTopic(text: string, choice: TopicChoice) {
  const notes = (await db.notes.toArray()).filter((n) => hasOldTopic(n) && key(n.topic) === key(text));
  let topic: { id: string; nameEn: string } | null = null;
  if (choice.kind === 'topic') topic = (await db.topics.get(choice.topicId)) ?? null;
  if (choice.kind === 'new') topic = await addTopic({ nameEn: text.trim(), area: 'other' });
  for (const n of notes) await setNoteTopic(n, topic, text.trim());
}

const startYear = (sy: string) => parseInt(sy, 10) || 0;

/**
 * Podpowiedź Year i roku szkolnego dla starej notatki: rok szkolny z daty utworzenia,
 * Year z klasy – cofnięty o tyle lat, ile minęło (klasa Year 8 w 2026/27 była Year 7 w 2025/26).
 */
export function suggestYear(n: NoteMeta, cls: ClassGroup | undefined) {
  const schoolYear = currentSchoolYear(new Date(n.createdAt));
  let levelId = cls?.levelId ?? null;
  const m = levelId?.match(/^level:year-(\d+)$/);
  if (m && cls) {
    const diff = startYear(cls.schoolYear || currentSchoolYear()) - startYear(schoolYear);
    const y = +m[1] - diff;
    levelId = y >= 1 && y <= 13 ? `level:year-${y}` : null;
  }
  return { levelId, schoolYear };
}

export async function applyYear(notes: NoteMeta[], classes: ClassGroup[]) {
  for (const n of notes) {
    const cls = classes.find((c) => c.id === n.classId);
    await db.notes.update(n.id, suggestYear(n, cls));
  }
}

export async function setTopicForNotes(ids: string[], topicId: string | null, text: string) {
  const t = topicId ? await db.topics.get(topicId) : undefined;
  for (const id of ids) {
    const n = await db.notes.get(id);
    if (n) await setNoteTopic(n, t ?? null, text);
  }
}
