/**
 * Tematy i poziomy (Years).
 *
 * Lista startowa jest tu, w kodzie, i kopiuje się do każdego konta przy starcie aplikacji.
 * Wpisy startowe mają stałe id (np. "topic:adding-fractions"), więc dwa komputery nie robią duplikatów,
 * i bardzo stary czas zmiany (_ts = 1), więc nigdy nie nadpiszą zmian zrobionych na innym komputerze.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Level, type Topic, type TopicArea } from './db';
import type { Lang } from '../i18n';

export const AREAS: { id: TopicArea; en: string; pl: string }[] = [
  { id: 'number', en: 'Number', pl: 'Liczby' },
  { id: 'algebra', en: 'Algebra', pl: 'Algebra' },
  { id: 'geometry', en: 'Geometry', pl: 'Geometria' },
  { id: 'statistics', en: 'Statistics and probability', pl: 'Statystyka i prawdopodobieństwo' },
  { id: 'other', en: 'Other', pl: 'Inne' },
];

/** Plan, rozdział 9: [slug, EN, PL, dział] */
const START_TOPICS: [string, string, string, TopicArea][] = [
  ['number-line', 'Number line', 'Oś liczbowa', 'number'],
  ['negative-numbers', 'Negative numbers', 'Liczby ujemne', 'number'],
  ['order-of-operations', 'Order of operations', 'Kolejność działań', 'number'],
  ['factors-multiples', 'Factors and multiples', 'Dzielniki i wielokrotności', 'number'],
  ['prime-numbers', 'Prime numbers', 'Liczby pierwsze', 'number'],
  ['simplifying-fractions', 'Simplifying fractions', 'Skracanie ułamków', 'number'],
  ['adding-fractions', 'Adding and subtracting fractions', 'Dodawanie i odejmowanie ułamków', 'number'],
  ['multiplying-fractions', 'Multiplying and dividing fractions', 'Mnożenie i dzielenie ułamków', 'number'],
  ['decimals', 'Decimals', 'Ułamki dziesiętne', 'number'],
  ['rounding', 'Rounding and estimation', 'Zaokrąglanie i szacowanie', 'number'],
  ['percentages', 'Percentages of amounts', 'Obliczanie procentu z liczby', 'number'],
  ['percentage-change', 'Percentage change', 'Zmiana procentowa', 'number'],
  ['ratio-proportion', 'Ratio and proportion', 'Stosunek i proporcja', 'number'],
  ['powers', 'Powers', 'Potęgi', 'number'],
  ['roots', 'Roots', 'Pierwiastki', 'number'],
  ['standard-form', 'Standard form', 'Notacja wykładnicza', 'number'],
  ['algebraic-expressions', 'Algebraic expressions', 'Wyrażenia algebraiczne', 'algebra'],
  ['expanding-factorising', 'Expanding and factorising', 'Mnożenie sum i wyłączanie przed nawias', 'algebra'],
  ['linear-equations', 'Linear equations', 'Równania liniowe', 'algebra'],
  ['inequalities', 'Inequalities', 'Nierówności', 'algebra'],
  ['rearranging-formulae', 'Rearranging formulae', 'Przekształcanie wzorów', 'algebra'],
  ['sequences', 'Sequences', 'Ciągi', 'algebra'],
  ['coordinates', 'Coordinates', 'Układ współrzędnych', 'algebra'],
  ['straight-line-graphs', 'Straight-line graphs', 'Wykresy funkcji liniowych', 'algebra'],
  ['angles', 'Angles', 'Kąty', 'geometry'],
  ['triangles-quadrilaterals', 'Triangles and quadrilaterals', 'Trójkąty i czworokąty', 'geometry'],
  ['area-perimeter', 'Area and perimeter', 'Pole i obwód', 'geometry'],
  ['pythagoras', "Pythagoras' theorem", 'Twierdzenie Pitagorasa', 'geometry'],
  ['circles', 'Circles', 'Koło i okrąg', 'geometry'],
  ['volume-surface-area', 'Volume and surface area', 'Objętość i pole powierzchni', 'geometry'],
  ['averages', 'Averages and range', 'Średnia, mediana, rozstęp', 'statistics'],
  ['charts-data', 'Charts and data', 'Diagramy i dane', 'statistics'],
  ['probability', 'Probability', 'Prawdopodobieństwo', 'statistics'],
];

const SEED_TS = 1;

function startTopics(): Topic[] {
  return START_TOPICS.map(([slug, nameEn, namePl, area], i) => ({
    id: 'topic:' + slug, slug, nameEn, namePl, area, relatedIds: [], sortOrder: (i + 1) * 10, builtin: true,
  }));
}

function startLevels(): Level[] {
  return Array.from({ length: 13 }, (_, i) => ({
    id: `level:year-${i + 1}`, nameEn: `Year ${i + 1}`, namePl: `Year ${i + 1}`, sortOrder: (i + 1) * 10, builtin: true,
  }));
}

/** Dodaje brakujące wpisy startowe (nie rusza istniejących ani zmienionych). */
export async function seedCatalog() {
  await db.transaction('rw', db.topics, db.levels, async () => {
    for (const [table, rows] of [[db.topics, startTopics()], [db.levels, startLevels()]] as const) {
      const have = new Set((await table.toCollection().primaryKeys()) as string[]);
      // _remote: zapis „nie do wysłania”; _ts = 1: przy pierwszym logowaniu nie nadpisze wersji z serwera
      const missing = (rows as (Topic | Level)[]).filter((r) => !have.has(r.id)).map((r) => ({ ...r, _ts: SEED_TS, _remote: 1 }));
      if (missing.length) await (table as typeof db.topics).bulkAdd(missing as Topic[]);
    }
  });
}

/** Bieżący rok szkolny, np. "2026/27" (od września nowy). */
export function currentSchoolYear(d = new Date()) {
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
}

/** Year z nazwy klasy, np. "Year 8 Blue" → "level:year-8"; inaczej null. */
export function guessLevelId(name: string) {
  const m = name.match(/\b(?:year|y)\s*(\d{1,2})\b/i);
  return m && +m[1] >= 1 && +m[1] <= 13 ? `level:year-${+m[1]}` : null;
}

// ---------- odczyt ----------

export const nameOf = (x: { nameEn: string; namePl: string }, lang: Lang) => (lang === 'pl' ? x.namePl || x.nameEn : x.nameEn || x.namePl);

const byOrder = <T extends { sortOrder: number }>(a: T, b: T) => a.sortOrder - b.sortOrder;

/** Wszystkie tematy (także ukryte), w kolejności. */
export function useTopics() {
  return useLiveQuery(() => db.topics.toArray().then((r) => r.sort(byOrder)), []) ?? [];
}

export function useLevels() {
  return useLiveQuery(() => db.levels.toArray().then((r) => r.sort(byOrder)), []) ?? [];
}

// ---------- zmiany ----------

export function slugify(s: string) {
  const map: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  return (
    s
      .toLowerCase()
      .replace(/[ąćęłńóśźż]/g, (c) => map[c])
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'topic'
  );
}

export async function addTopic(p: { nameEn: string; namePl?: string; area: TopicArea }) {
  const all = await db.topics.toArray();
  const inArea = all.filter((t) => t.area === p.area);
  const topic: Topic = {
    id: crypto.randomUUID(),
    slug: slugify(p.nameEn),
    nameEn: p.nameEn.trim(),
    namePl: (p.namePl ?? '').trim(),
    area: p.area,
    relatedIds: [],
    sortOrder: Math.max(0, ...inArea.map((t) => t.sortOrder)) + 1,
  };
  await db.topics.add(topic);
  return topic;
}

export const updateTopic = (id: string, patch: Partial<Pick<Topic, 'nameEn' | 'namePl' | 'area' | 'hidden'>>) => db.topics.update(id, patch);

export async function addLevel(nameEn: string) {
  const all = await db.levels.toArray();
  const level: Level = { id: crypto.randomUUID(), nameEn: nameEn.trim(), namePl: '', sortOrder: Math.max(0, ...all.map((l) => l.sortOrder)) + 10 };
  await db.levels.add(level);
  return level;
}

export const updateLevel = (id: string, patch: Partial<Pick<Level, 'nameEn' | 'namePl' | 'hidden'>>) => db.levels.update(id, patch);
