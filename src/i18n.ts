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
  'tidy.link': 'To tidy up',
  'tidy.title': 'To tidy up',
  'tidy.help': 'Older notes made before topics and Years. Nothing changes until you click Apply.',
  'tidy.done': 'All notes have a topic, a Year and a school year.',
  'tidy.topics': 'Old topics',
  'tidy.topics.help': 'These topics were typed by hand and are not on the topic list. Pick a matching topic, add it to the list, or keep the text as it is.',
  'tidy.topics.new': 'Add to the topic list',
  'tidy.topics.keep': 'Keep as plain text',
  'tidy.suggested': 'suggested',
  'tidy.years': 'Year and school year',
  'tidy.years.help': 'Suggested from the class (its Year now) and the date the note was made.',
  'tidy.years.setClass': 'Set the Year of this class first:',
  'tidy.apply': 'Apply',
  'tidy.noTopic': 'Notes without a topic',
  'tidy.noTopic.help': 'Tick notes, pick a topic, done. Notes without a topic do not show up in Lesson mode.',
  'tidy.selectAll': 'All',
  'tidy.pickTopic': 'Pick a topic…',
  'tidy.setTopic': 'Set topic',
  'tidy.open': 'Open',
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
  'tidy.link': 'Do uporządkowania',
  'tidy.title': 'Do uporządkowania',
  'tidy.help': 'Starsze notatki sprzed tematów i Years. Nic się nie zmieni, dopóki nie klikniesz Zastosuj.',
  'tidy.done': 'Wszystkie notatki mają temat, Year i rok szkolny.',
  'tidy.topics': 'Stare tematy',
  'tidy.topics.help': 'Te tematy były wpisane ręcznie i nie ma ich na liście. Wybierz pasujący temat, dodaj go do listy albo zostaw tekst.',
  'tidy.topics.new': 'Dodaj do listy tematów',
  'tidy.topics.keep': 'Zostaw jako zwykły tekst',
  'tidy.suggested': 'podpowiedź',
  'tidy.years': 'Year i rok szkolny',
  'tidy.years.help': 'Podpowiedź z klasy (jej obecny Year) i z daty utworzenia notatki.',
  'tidy.years.setClass': 'Najpierw ustaw Year tej klasy:',
  'tidy.apply': 'Zastosuj',
  'tidy.noTopic': 'Notatki bez tematu',
  'tidy.noTopic.help': 'Zaznacz notatki, wybierz temat, gotowe. Notatki bez tematu nie pokazują się w trybie lekcji.',
  'tidy.selectAll': 'Wszystkie',
  'tidy.pickTopic': 'Wybierz temat…',
  'tidy.setTopic': 'Ustaw temat',
  'tidy.open': 'Otwórz',
};

const DICTS: Record<Lang, Partial<Record<TKey, string>>> = { en, pl };

export const translate = (lang: Lang, key: TKey) => DICTS[lang][key] ?? en[key];

/** Funkcja t() dla komponentu – odświeża się po zmianie języka. */
export function useT() {
  const lang = useUI((s) => s.lang);
  return (key: TKey) => translate(lang, key);
}
