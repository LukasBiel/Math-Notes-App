/**
 * Teksty interfejsu w dwóch językach. Nowe ekrany korzystają tylko z t('klucz');
 * stare teksty są przenoszone tutaj stopniowo. Brak tłumaczenia = tekst angielski.
 */
import { useUI } from './ui/store';

export type Lang = 'en' | 'pl';

const en = {
  'tab.games': 'Games',
  'tab.lesson': 'Lesson',
  'tab.notes': 'Notes',
  'tab.materials': 'Materials',
  'tab.settings': 'Settings',
  'tab.materials.title': 'Your materials and the class site for students (only you see this tab)',
  'games.soon.title': 'Game catalogue – coming soon',
  'games.soon.text': 'All games in one place: a rules video, levels, printables to download and a Play button for online games.',
  'lesson.soon.title': 'Lesson mode – coming soon',
  'lesson.soon.text': 'Pick a topic and a Year to see matching games and your old notes on that topic.',
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.soon': 'Topics and Years will be edited here.',
  'admin.only': 'Only the admin can open this tab.',
} as const;

export type TKey = keyof typeof en;

const pl: Partial<Record<TKey, string>> = {
  'tab.games': 'Gry',
  'tab.lesson': 'Lekcja',
  'tab.notes': 'Notatki',
  'tab.materials': 'Materiały',
  'tab.settings': 'Ustawienia',
  'tab.materials.title': 'Twoje materiały i strona klasy dla uczniów (tę zakładkę widzisz tylko Ty)',
  'games.soon.title': 'Katalog gier – wkrótce',
  'games.soon.text': 'Wszystkie gry w jednym miejscu: nagranie z zasadami, poziomy, pliki do druku i przycisk Play dla gier online.',
  'lesson.soon.title': 'Tryb lekcji – wkrótce',
  'lesson.soon.text': 'Wybierz temat i Year, a zobaczysz pasujące gry i swoje stare notatki z tego tematu.',
  'settings.title': 'Ustawienia',
  'settings.language': 'Język',
  'settings.soon': 'Tutaj będzie edycja tematów i poziomów (Years).',
  'admin.only': 'Tę zakładkę może otworzyć tylko admin.',
};

const DICTS: Record<Lang, Partial<Record<TKey, string>>> = { en, pl };

export const translate = (lang: Lang, key: TKey) => DICTS[lang][key] ?? en[key];

/** Funkcja t() dla komponentu – odświeża się po zmianie języka. */
export function useT() {
  const lang = useUI((s) => s.lang);
  return (key: TKey) => translate(lang, key);
}
