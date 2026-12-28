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
  'settings.classes': 'Classes',
  'settings.classes.help': 'Set the Year and school year of each class. New notes take them from the class.',
  'settings.classes.noYear': '— choose Year —',
  'settings.classes.empty': 'No classes yet – add them in Notes (sidebar, Classes +).',
  'settings.levels': 'Levels (Years)',
  'settings.levels.help': 'Each class has a Year. A note keeps the Year its class had when the note was made.',
  'settings.levels.add': 'New level, e.g. Reception',
  'settings.topics': 'Topics',
  'settings.topics.help': 'Pick these when you create a note. Rename them, add your own or hide the ones you never teach.',
  'settings.topics.search': 'Find a topic…',
  'settings.topics.add': 'New topic (English name)',
  'settings.topics.area': 'Area',
  'settings.hide': 'Hide (it stays on old notes)',
  'settings.show': 'Show again',
  'settings.showHidden': 'Show hidden',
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
  'settings.classes': 'Klasy',
  'settings.classes.help': 'Ustaw Year i rok szkolny każdej klasy. Nowe notatki biorą je z klasy.',
  'settings.classes.noYear': '— wybierz Year —',
  'settings.classes.empty': 'Nie ma jeszcze klas – dodaj je w Notes (panel boczny, Classes +).',
  'settings.levels': 'Poziomy (Years)',
  'settings.levels.help': 'Każda klasa ma swój Year. Notatka zapamiętuje Year, który klasa miała przy jej tworzeniu.',
  'settings.levels.add': 'Nowy poziom, np. Reception',
  'settings.topics': 'Tematy',
  'settings.topics.help': 'Wybierasz je przy tworzeniu notatki. Możesz zmienić nazwę, dodać własne albo ukryć te, których nie uczysz.',
  'settings.topics.search': 'Szukaj tematu…',
  'settings.topics.add': 'Nowy temat (nazwa angielska)',
  'settings.topics.area': 'Dział',
  'settings.hide': 'Ukryj (zostaje w starych notatkach)',
  'settings.show': 'Pokaż z powrotem',
  'settings.showHidden': 'Pokaż ukryte',
  'admin.only': 'Tę zakładkę może otworzyć tylko admin.',
};

const DICTS: Record<Lang, Partial<Record<TKey, string>>> = { en, pl };

export const translate = (lang: Lang, key: TKey) => DICTS[lang][key] ?? en[key];

/** Funkcja t() dla komponentu – odświeża się po zmianie języka. */
export function useT() {
  const lang = useUI((s) => s.lang);
  return (key: TKey) => translate(lang, key);
}
