# MathDesk: plan rozbudowy notesu

Ten plik jest instrukcją dla AI, które ma dostęp do folderu z notesem. Przeczytaj go w całości, zanim cokolwiek zmienisz.

Nazwa "MathDesk" jest robocza. Trzymaj ją w jednym miejscu w konfiguracji (`APP_NAME`), żeby dało się ją zmienić w minutę.

---

## 1. O co chodzi

**Właściciel:** Łukasz, nauczyciel matematyki. Uczy po polsku i angielsku. Ma już działający notes do matematyki, który sam zrobił z pomocą AI.

**Cel teraz:** rozbudować notes o katalog gier Łukasza i tryb lekcji. Łukasz używa go tak, jakby miał pełną subskrypcję, plus ma narzędzia tylko dla siebie (admin).

**Cel później:** sprzedawać to innym nauczycielom matematyki jako subskrypcję, głównie po angielsku. **Główna zachęta do kupna to dostęp do autorskich gier Łukasza:** karcianych, planszowych i online. Druga zachęta to notes z eksportem i importem PDF oraz tryb lekcji.

**Aplikacja od początku jest budowana dla wielu kont nauczycieli z subskrypcją,** nawet gdy na razie korzysta z niej tylko Łukasz. Każde dane użytkownika mają właściciela, a dostęp do gier zależy od planu.

**Zdanie, które rozstrzyga spory:** *"Wybieram temat i poziom, i od razu widzę gry i swoje stare notatki, których mogę użyć."* Jeśli funkcja w tym nie pomaga, a nie jest częścią katalogu gier ani notesu, nie budujemy jej teraz.

### Dwie warstwy: produkt i narzędzia admina

| Produkt (każdy nauczyciel z kontem) | Tylko admin (Łukasz) |
|---|---|
| **Notes**: rysowanie, klasy, eksport i import PDF | **strona klasy dla uczniów** (`/site/<klasa>`) |
| **Games**: katalog gier Łukasza, podgląd, nagranie, Play, pliki do pobrania | **Materials**: własna biblioteka plików i linków |
| **Lesson**: temat i poziom → gry i własne notatki | **panel gier**: dodawanie gier, wariantów i plików |
| konto, później subskrypcja | ustawienia dla wszystkich (np. lista tematów startowych) |

**Inni nauczyciele nie wgrywają własnych plików na stałe** (bez biblioteki materiałów). Do ich konta trafia tylko to, co jest w notatkach: rysunki, wklejone obrazki i strony z importu PDF. Tak jest prościej i taniej, a ich miejsce na serwerze ogranicza limit na konto (rozdział 6).

**To nie jest planer lekcji.** Aplikacja zbiera rzeczy i ułatwia decyzję. Nie układa lekcji minuta po minucie i nie prowadzi prezentacji.

### Zakładki aplikacji

Osobne zakładki. Każda działa sama, bez pozostałych.

| Zakładka | Do czego | Kto ją widzi |
|---|---|---|
| **Games** | katalog gier; każda gra ma swoją podstronę z podglądem, nagraniem, poziomami i plikami do pobrania | każdy, także ktoś, kto chce tylko gier |
| **Lesson** | tryb lekcji: wybór tematu i poziomu, potem propozycje gier i stare notatki | każdy nauczyciel z kontem |
| **Notes** | notes jak dotychczas; **klasa jest tu najważniejsza** | każdy nauczyciel z kontem |
| **Materials** | biblioteka Łukasza (karty pracy, linki, nagrania) i strona klasy dla uczniów | **tylko admin** |

### Jak ma działać typowy dzień

1. Łukasz otwiera **Lesson** i wybiera temat i poziom, np. "Adding fractions, Year 8".
2. Widzi gry pasujące do tematu i poziomu i swoje stare notatki z tego tematu na tym poziomie, także z zeszłych lat. Jako admin widzi też swoje materiały.
3. Jednym kliknięciem uruchamia grę online, pobiera paczkę do druku, otwiera starą notatkę albo tworzy nową.
4. Nowa notatka otwiera się w **Notes**. Temat jest już wpisany, a klasę Łukasz wybiera jak zawsze. Poziom notatki bierze się z klasy, nie z trybu lekcji.

Przy tworzeniu notatki bezpośrednio w **Notes** jest tak samo: wybór klasy ustala poziom notatki.

### Stan obecny (grudzień 2026)

Część założeń planu jest już zrobiona. Przy każdym etapie sprawdź, co z tego zostało:

- git i repozytorium na GitHubie, wdrożenie przez Coolify na Hetznerze
- Postgres na serwerze; notes działa lokalnie (IndexedDB) i synchronizuje się z serwerem
- logowanie przez Google z listą dozwolonych adresów (`ALLOWED_EMAILS`); aplikacja działa też z komputera w szkole
- klasy w notesie (bez poziomu i roku szkolnego); notatki mają temat jako wolny tekst i typ (Lesson, Review…)
- **strona klasy dla uczniów** (`/site`): publiczne materiały danej klasy, panel dodawania, publikacja notatek z eksportu PDF; pliki trzymane w bazie i wydawane przez serwer

---

## 2. Zasady pracy dla AI

1. **Najpierw poznaj projekt.** Zacznij od Etapu 0. Nie zgaduj technologii ani struktury.
2. **Notes musi cały czas działać.** To codzienne narzędzie. Po każdym etapie stare notatki mają się otwierać tak jak wcześniej.
3. **Nie ruszaj danych bez kopii.** Przed każdą zmianą sposobu zapisu zrób kopię i sprawdź, że da się ją odtworzyć.
4. **Zostań przy obecnej technologii.** Nie przepisuj aplikacji na nowy framework. Jeśli uważasz, że to konieczne, napisz dlaczego i poczekaj na zgodę.
5. **Jeden etap na raz.** Po etapie zatrzymaj się, pokaż, co kliknąć, żeby sprawdzić efekt, i poczekaj na "dalej".
6. **Małe zmiany w git.** Jeden commit na jedną logiczną zmianę. Jeśli projekt nie ma gita, zaproponuj jego założenie w Etapie 0.
7. **Nie dodawaj funkcji spoza planu.** Nowe pomysły wpisuj do `IDEAS.md`.
8. **Pytaj, gdy decyzji nie da się łatwo cofnąć:** usuwanie danych, zmiana bazy, publikacja w internecie, płatne usługi. W drobiazgach wybierz rozsądnie i zapisz wybór w `DECISIONS.md`.
9. **Tłumacz po polsku i prosto.** Łukasz dobrze myśli o bazach danych i logice, ale nie pisze biegle w JavaScripcie i TypeScripcie.
10. **Nie zapisuj haseł ani kluczy w kodzie.** Tylko zmienne środowiskowe i `.env` poza gitem.

---

## 3. Zakres

### Budujemy teraz

- bazę tematów i poziomów (angielskie Years)
- tryb lekcji: gry i stare notatki dla wybranego tematu i poziomu
- katalog gier z podstronami (podgląd, nagranie, poziomy, pliki do pobrania)
- panel admina do dodawania gier i ich plików
- podpięcie istniejących gier online (robi AI, patrz 5.6)
- tylko dla admina: biblioteka materiałów połączona ze stroną klasy dla uczniów
- później: sesje na żywo do gier online (kod dla uczniów, podgląd postępów dla nauczyciela)
- przygotowanie pod konta, plany, limit miejsca i dwa języki

### Nie budujemy teraz

- planera lekcji z krokami, czasem i harmonogramem
- trybu prezentacji i minutnika
- płatności i publicznej rejestracji
- kont uczniów i ocen (wyniki w sesjach na żywo tylko na nick i tymczasowo, patrz 5.7)
- dziennika, czatu, kalendarza szkolnego
- generatora AI do tworzenia materiałów
- biblioteki plików i strony klasy dla innych nauczycieli (to narzędzia tylko Łukasza)
- udostępniania materiałów między nauczycielami
- aplikacji mobilnej

---

## 4. Model danych

Nazwy w kodzie po angielsku. Dopasuj typy do obecnej bazy.

**Najważniejsza zasada:** wszystko łączy się przez **temat i poziom**. Materiały i gry nie są przypisane do konkretnej klasy, tylko do tematu i poziomu. Dzięki temu zostają na kolejne lata. Klasa ma znaczenie tylko w notesie i na stronie klasy dla uczniów.

**Dwa rodzaje danych:**

- **dane nauczyciela** (notatki, klasy, obrazki): każdy wiersz ma `owner_id`; nauczyciel widzi tylko swoje;
- **treść wspólna** (gry, warianty, pliki gier, lista tematów i poziomów startowych): tworzy ją admin, czytają wszyscy według planu (`canAccess`).

Materiały (biblioteka) i strona klasy to dane admina: mają `owner_id`, ale ekrany do nich widzi tylko rola `admin`.

### Topic (temat)

| Pole | Opis |
|---|---|
| id, slug | np. `adding-fractions` |
| name_en, name_pl | nazwa w obu językach |
| area | number, algebra, geometry, statistics |
| related_topic_ids | tematy sąsiednie, do podpowiedzi |
| sort_order | kolejność |

### Level (poziom)

`id`, `name_en`, `name_pl`, `sort_order`. **Poziomy to angielskie Years**, np. "Year 7", "Year 8". Lista jest edytowalna w ustawieniach. Materiał może mieć kilka poziomów.

### Material (materiał, tylko admin)

Biblioteka Łukasza. Gry w katalogu też są materiałami (typ `game_online` lub `game_print`), ale katalog widzą wszyscy.

| Pole | Opis |
|---|---|
| id, owner_id | właściciel od pierwszego dnia, nawet gdy użytkownik jest jeden |
| type | `note`, `worksheet`, `game_online`, `game_print`, `video`, `script`, `link` |
| title, description | tytuł i krótki opis |
| language | `en`, `pl`, `none` |
| translation_group_id | łączy wersje językowe tego samego materiału |
| topics, levels | relacje wiele do wielu |
| difficulty | `easy`, `medium`, `hard` lub puste |
| duration_min, prep_min | czas gry i przygotowania |
| group_size | np. `solo`, `pairs`, `groups_4`, `whole_class` |
| noise_level | 1-5 |
| status | `draft`, `testing`, `ready`, `archived` |
| rights | `mine`, `third_party`, `unknown` |
| access | `free`, `pro` |
| created_at, updated_at, last_used_at | daty |

**`rights` jest ważne.** Łukasz będzie importował też cudze karty pracy na własny użytek. Tylko materiał z `rights = mine` może kiedykolwiek trafić do sprzedaży. Domyślna wartość przy imporcie to `unknown`. Blokadę egzekwuj na serwerze, nie tylko w interfejsie.

### MaterialFile (plik materiału)

`id`, `material_id`, `role`, `storage_key`, `original_name`, `mime`, `size`, `version`, `created_at`

`role`: `main`, `answer_key`, `teacher_script`, `student_rules`, `cards`, `board`, `thumbnail`

Jeden materiał może mieć wiele plików, np. gra = zasady + karty + plansza + klucz + skrypt.

### Game i GameVariant (gra i jej wersja na poziom)

Gra to materiał typu `game_online` lub `game_print` z dodatkowymi polami podstrony: `slug`, `summary`, `preview_image`, `explainer_video` (nagranie tłumaczące zasady).

**Jedna gra może mieć kilka wariantów na różne poziomy.** Wariant to nie tylko inne zadania: może mieć też inne zasady, planszę czy karty.

`GameVariant`: `id`, `game_id`, `name` (np. "Year 7 – easy"), `levels`, `topics`, `difficulty`, `duration_min`, `group_size`, `deck_id` (opcjonalna talia zadań), `access` (`free`, `pro`)

Pliki (zasady, karty, plansza, klucz, skrypt) mogą należeć do całej gry albo do konkretnego wariantu. Tryb lekcji proponuje gry według tematu i poziomu wariantu.

### ClassGroup (konkretna klasa)

`id`, `owner_id`, `name` (np. "7A"), `level_id`, `school_year` (np. "2026/27"), `archived`

Bez listy uczniów i bez nazwisk.

### Tryb lekcji

Tryb lekcji nie ma własnych danych na start: to widok liczony z tematu i poziomu. Zapamiętaj tylko ostatnio otwierane pary temat + poziom, żeby wrócić jednym kliknięciem. Przypinanie rzeczy do konkretnej klasy (dawny "TopicPanel") jest w `IDEAS.md`.

### TestLog (dziennik testów gier)

`id`, `material_id`, `date`, `class_group_id`, `students_count`, `real_duration_min`, `actual_noise`, `questions_asked`, `what_broke`, `fix_next`, `play_again` (tak/nie)

To pomoże Łukaszowi dopracować gry i pokaże, które są gotowe na sprzedaż.

### User i Plan (na przyszłość)

`User`: `id`, `email`, `name`, `role` (`admin`, `teacher`), `locale`

`Subscription`: `user_id`, `plan` (`free`, `pro`), `status`, `current_period_end`, `provider`, `provider_ref`

Teraz jest jeden użytkownik: Łukasz, `role = admin`, `plan = pro`. Przyszli nauczyciele: `role = teacher`, plan według subskrypcji.

Tematy i poziomy: admin tworzy listę startową dla wszystkich; nauczyciel może dopisać własne tematy (z `owner_id`), widoczne tylko u niego.

### Notatki

Nie przerabiaj treści istniejących notatek. Do opisu notatki (metadanych) dochodzą opcjonalne pola `topic_id`, `level_id` i `school_year`. Klasa (`class_id`) już tam jest. Stare notatki bez tych pól działają jak dotąd.

- **W notesie klasa jest najważniejsza.** Przy tworzeniu notatki wybór klasy ustala jej poziom i rok szkolny.
- **Poziom i rok zapisują się w notatce w chwili tworzenia lub przypisania klasy.** Nie są odczytywane z klasy za każdym razem. Inaczej za rok, gdy 7A przejdzie do ósmej klasy, jej stare notatki „awansowałyby” razem z nią i zniknęły z trybu lekcji dla Year 7.
- Notatka tworzona z trybu lekcji dostaje temat automatycznie. Klasę wybiera Łukasz, a poziom bierze się z klasy, nawet jeśli lekcja miała inny poziom.
- Stary temat jako wolny tekst przenieś na listę tematów: dopasuj automatycznie, a niepewne przypadki pokaż do potwierdzenia.
- Stara notatka bez tematu dalej działa i trafia na listę "Do uporządkowania".
- Jeśli rok starej notatki nie jest znany, podpowiedz go z daty utworzenia. Nie zapisuj bez potwierdzenia.

### LiveSession (sesja na żywo, późniejszy etap)

`LiveSession`: `id`, `owner_id`, `game_id`, `variant_id`, `code` (np. 4 cyfry), `status`, `created_at`, `ended_at`

`LivePlayer`: `id`, `session_id`, `nickname`, `joined_at`

`LiveEvent`: `id`, `session_id`, `player_id`, `type`, `correct`, `level`, `payload`, `at`

Bez kont uczniów, tylko nick. Dane sesji kasuj automatycznie po 30 dniach.

---

## 5. Ekrany

### 5.1 Games: katalog gier (główny produkt)

- kafelki gier z obrazkiem podglądu, nazwą, typem (online / do druku), poziomami i czasem
- filtry: temat, poziom (Year), typ, czas, wielkość grupy
- ktoś, kto chce tylko gier, nie musi nigdy wchodzić do innych zakładek

**Podstrona gry**

- na górze: nazwa, krótki opis, obrazek lub podgląd, **nagranie tłumaczące zasady**
- **wybór wariantu (poziomu)**: każdy wariant pokazuje Year, temat, trudność, czas, liczbę osób i hałas
- **materiały do pobrania** dla wybranego wariantu: zasady, karty, plansza, skrypt dla nauczyciela i wyraźnie oznaczony klucz odpowiedzi. Całość jako ZIP albo pojedyncze pliki.
- gra online: przycisk **Play** (uruchamia grę w odizolowanej ramce), później także **Start live session** (5.7)
- przy grach z ograniczonym dostępem: podgląd dla wszystkich, pliki i pełna gra według `canAccess`

**Panel gier (tylko admin)**

- dodanie gry: nazwa, opis, typ (online / do druku), obrazek, nagranie
- warianty: poziomy, tematy, czas, liczba osób, hałas, dostęp (free / pro)
- pliki gry lub wariantu przeciągane z dysku, z rolą (zasady, karty, plansza, klucz, skrypt)
- gry do druku Łukasz wrzuca sam przez ten panel; gry online podpina AI (5.6), a w panelu uzupełnia się opis, nagranie i warianty

### 5.2 Lesson: tryb lekcji

- dwa duże wybory: **temat** (z wyszukiwaniem) i **poziom (Year)**, potem "Open"
- ostatnio otwierane pary temat + poziom, jednym kliknięciem
- można też zacząć od klasy: wybór klasy ustawia jej poziom

Po otwarciu sekcje na jednym ekranie:

| Sekcja | Co pokazuje | Co można zrobić |
|---|---|---|
| **Games** | warianty gier pasujące do tematu i poziomu | Play, pobierz paczkę, przejdź na podstronę gry |
| **My notes** | notatki z tego tematu na tym poziomie, najnowsze na górze, z podpisem "7B, 2025/26" | otworzyć, skopiować jako nową |
| **Materials** (tylko admin) | karty pracy, nagrania i linki z tego tematu i poziomu | podgląd, pobierz, opublikuj na stronie klasy |

Na górze przycisk **New note** (przechodzi do Notes z wpisanym tematem; klasę wybiera się jak zawsze), a dla admina także **Add material** (temat i poziom już wpisane). Na dole zwinięte "Tematy pokrewne".

**Zasady trybu lekcji**

- Otwarcie starej notatki nie zmienia jej. Do pracy z nową klasą służy "Skopiuj jako nową".
- Kolejność propozycji: ten sam temat i poziom, potem ten sam temat z sąsiedniego poziomu, na końcu tematy pokrewne. W każdej grupie najpierw status `ready`. Bez AI.
- Gra pokazuje czas, wielkość grupy i hałas, żeby decyzja zajęła chwilę.
- Pusta sekcja ma jedno zdanie i przycisk dodania, a nie puste miejsce.
- Ekran ma dobrze działać na laptopie i tablecie.

### 5.3 Notes

Działa jak dotychczas. Zmiany:

- przy nowej notatce wybór klasy ustala poziom (i rok szkolny) notatki
- temat wybierany z listy tematów (z wyszukiwaniem), z możliwością dopisania nowego
- notatka otwarta z trybu lekcji ma temat już wpisany

### 5.4 Materials: biblioteka (tylko admin)

Narzędzie Łukasza do własnych materiałów i strony klasy. Inni nauczyciele tej zakładki nie widzą.

- połączona ze stroną klasy dla uczniów: materiał z biblioteki można jednym kliknięciem opublikować na stronie wybranej klasy; obecne wpisy strony klasy przenieś do biblioteki
- wyszukiwarka po tytule i opisie
- filtry: temat, poziom, typ, język, status, hałas, czas
- służy do szukania poza jednym tematem i do porządków; na co dzień wystarcza tryb lekcji
- widok kafelków i listy
- podgląd PDF bez pobierania

### 5.5 Panel dodawania materiałów (tylko admin)

Ten sam sposób dodawania służy do materiałów w bibliotece i do plików w panelu gier.

Cel: karta pracy dodana w 10 sekund. Z trybu lekcji jeszcze szybciej, bo temat i poziom są już znane.

**Szybkie dodawanie**

- przeciągnij pliki w dowolne miejsce biblioteki lub trybu lekcji albo wklej link
- można wrzucić wiele plików naraz
- typ zgadywany po pliku: PDF = karta pracy, wideo lub link do wideo = nagranie
- tytuł podpowiadany z nazwy pliku
- wymagany jest tylko temat i poziom; reszta może poczekać
- przycisk "Zastosuj temat i poziom do wszystkich"
- ostatnio użyty temat i poziom są podpowiadane jako pierwsze
- zapis roboczy automatyczny; zamknięcie karty nie gubi pracy

**Pełna edycja, w sekcjach**

1. Podstawy: tytuł, typ, temat, poziom, język
2. Pliki: każdy z rolą, podgląd, podmiana na nową wersję bez utraty starej
3. Dla nauczyciela: czas, przygotowanie, wielkość grupy, hałas 1-5
4. Nagrania: osobno "dla uczniów" i "dla nauczyciela"
5. Sprzedaż: status, prawa, darmowe czy pro

**Nagrania:** na start obsłuż link do wideo (np. niepubliczny film na YouTube) z osadzonym odtwarzaczem oraz mały plik wideo. Nie buduj własnego przetwarzania wideo.

**Lista kontrolna gotowości** przy grze do druku. Pokaż, czego brakuje:

- zasady dla uczniów na jednej stronie
- karty lub plansza
- klucz odpowiedzi
- skrypt dla nauczyciela
- nagranie dla uczniów
- czas, liczba osób, hałas
- co najmniej 2 wpisy w dzienniku testów
- prawa ustawione na `mine`

Brakujące punkty nie blokują zapisu. Blokują tylko ustawienie statusu `ready`.

### 5.6 Gry: technicznie

Każda gra online ma wpis w katalogu i plik opisu `game.json`:

```json
{
  "id": "walker",
  "title": { "en": "Walker", "pl": "Walker" },
  "entry": "index.html",
  "topics": ["number-line"],
  "levels": ["year-9"],
  "settings": [
    { "key": "range", "type": "select", "options": [10, 20, 100], "default": 20 }
  ]
}
```

Istniejące gry osadzaj najpierw bez przepisywania. Ustawienia przekazuj w adresie strony. Dopiero gdy to działa, ujednolicaj kod.

Istniejące gry leżą poza repozytorium notesu, w `C:\Users\lukas` (opis w `AUDIT.md`, rozdział 8).

**Gry online podpina AI:** kopiuje pliki gier z `number_line` (Number Line, Walker, Solver, Triangle Lab) i `math_graph` (Interpolate) do folderu `games/<id>/` w repozytorium. Każda dostaje swój `game.json`. Serwer wydaje je jak zwykłe pliki, a aplikacja osadza je w odizolowanej ramce. Gry są częścią aplikacji, więc nie zajmują miejsca w bazie, a nowa wersja gry to zwykły commit.

**Gry do druku wrzuca Łukasz** przez panel gier (5.1), kiedy chce. AI nie przenosi ich sama. Przykłady na później: Milionerzy, Bitwa morska, Sanie Mikołaja, Life Simulator, aukcja z procentami, licytacja w ciemno.

**Talie zadań:** licytacja i gra planszowa korzystają z wymiennych kart. Trzymaj talie jako dane, a nie jako gotowe obrazki:

```json
{
  "id": "powers-easy-en",
  "game": "blind-auction",
  "topic": "powers",
  "level": "year-9",
  "language": "en",
  "cards": [
    { "prompt": "(-2)^3", "answer": -8 },
    { "prompt": "-(2^4)", "answer": -16 }
  ]
}
```

Odpowiedzi liczbowe sprawdzaj kodem, a nie na oko. Generowanie PDF z talii to osobny krok w Etapie 4.

Talia jest tylko jednym z elementów wariantu gry. Wariant na inny poziom może mieć też inne zasady, planszę albo karty, czyli własne pliki.

### 5.7 Sesje na żywo (gra na kod)

1. Nauczyciel przy grze online klika **Start live session** i dostaje kod, np. `4821`.
2. Uczniowie wchodzą na prosty adres (np. `/play`), wpisują kod i nick, a potem grają. Nie zakładają kont.
3. Nauczyciel widzi na żywo listę graczy, poziom każdego, liczbę dobrych i złych odpowiedzi oraz miejsca, gdzie się zacinają. Po sesji widzi podsumowanie.

Technicznie:

- połączenie na żywo (WebSocket) przez obecny serwer Hono, bez nowej technologii
- gra wysyła krótkie meldunki do ramki, która ją osadza (`postMessage`), a ramka przekazuje je serwerowi; w grze to kilka linijek, bez przepisywania
- gra działa też bez sesji, zwyczajnie przez Play
- tylko nicki, bez nazwisk; przy wejściu przypomnienie "Use a nickname, not your full name"; dane sesji kasowane po 30 dniach

---

## 6. Przygotowanie pod sprzedaż

Budujemy tak, żeby później nie trzeba było przepisywać, ale **bez uruchamiania sprzedaży teraz**.

1. **Jedna funkcja decyduje o dostępie:** `canAccess(user, material)`. Nigdzie indziej w kodzie nie sprawdzaj planu.
2. **Właściciel wszędzie.** Każde zapytanie o dane filtruje po `owner_id` po stronie serwera.
3. **Pliki prywatne.** Nie trzymaj ich w publicznym folderze. Plik wydaje serwer po sprawdzeniu dostępu.
4. **Przełącznik podglądu dla admina:** "Zobacz jako: ja / plan darmowy / plan pro".
5. **Dwa języki interfejsu.** Teksty w plikach tłumaczeń `en` i `pl`, domyślnie `en`. Bez tekstów wpisanych na sztywno.
6. **Płatności za jednym modułem** `billing` z pustą implementacją. Wybór operatora to osobna decyzja.
7. **Materiały w sprzedaży oddzielone od prywatnych.** Do oferty trafia tylko to, co spełnia jednocześnie: `status = ready`, `rights = mine`, publikacja włączona ręcznie przez admina.
8. **Limit miejsca na konto.** Nauczyciele nie wgrywają plików, ale notatki z obrazkami i importem PDF zajmują miejsce. Każde konto ma limit (np. 1 GB, do ustalenia), a przy jego końcu jest czytelny komunikat. Narzędzia admina limitu nie mają.

Planowany podział, do sprawdzenia później:

| Darmowe | Pro |
|---|---|
| kilka pełnych gier na jednym poziomie | wszystkie gry, poziomy i talie |
| podgląd wszystkich gier | skrypty, nagrania, klucze odpowiedzi |
| notes | tryb lekcji, notes z zapisem na serwerze i większym limitem |

---

## 7. Bezpieczeństwo i prywatność

- Aplikacja działająca tylko na komputerze Łukasza może nie mieć logowania. **Zanim trafi na serwer, logowanie jest obowiązkowe.**
- Do logowania użyj sprawdzonego rozwiązania. Nie pisz własnego.
- Sprawdzaj typ i rozmiar wgrywanych plików. Nadawaj im własne nazwy w magazynie.
- Pliki HTML z grami dodaje tylko admin (gry online trafiają do repozytorium). Osadzaj je w odizolowanej ramce.
- Inni nauczyciele nie wgrywają plików poza notatkami.
- Nie zbieraj danych uczniów. W panelu dodawania pokaż krótkie przypomnienie: "Nie dodawaj prac z nazwiskami uczniów".
- Automatyczna kopia bazy i plików raz dziennie, z instrukcją odtworzenia w `BACKUP.md`.
- Eksport wszystkich danych do pliku ZIP jednym przyciskiem.
- Przed wpuszczeniem pierwszego obcego użytkownika: przegląd bezpieczeństwa zrobiony przez doświadczoną osobę, regulamin i polityka prywatności.

---

## 8. Etapy

### Etap 0. Rozpoznanie i kopia

**Bez zmian w działaniu aplikacji.** Git, Postgres i logowanie już są (patrz "Stan obecny" w rozdziale 1).

- [x] Przeczytaj cały projekt i opisz w `AUDIT.md`: technologia, uruchamianie, struktura, sposób zapisu notatek, strona klasy, słabe punkty
- [x] Przejrzyj istniejące gry poza repozytorium (5.6) i opisz je w `AUDIT.md`: co to jest, jak się uruchamia, czy da się osadzić bez zmian
- [x] Włącz codzienną kopię Postgresa w Coolify, zrób kopię ręcznie i sprawdź jej odtworzenie lokalnie; opisz to w `BACKUP.md`
- [x] Wypisz, co w tym planie nie pasuje do obecnego kodu, i zaproponuj zmiany w `DECISIONS.md`

**Gotowe, gdy:** Łukasz przeczytał `AUDIT.md`, zaakceptował `DECISIONS.md`, a kopia jest sprawdzona.

### Etap 1. Szkielet, tematy i poziomy

- [x] Nawigacja z zakładkami: Games, Lesson, Notes, a dla admina także Materials; ustawienia pod ikoną ⚙; Notes działa jak dotąd
- [x] Rola użytkownika (`admin`, `teacher`): Łukasz = admin; strona klasy i panele admina widoczne tylko dla admina, także po stronie serwera
- [x] `owner_id` w tabelach strony klasy; migracje, które da się cofnąć (`DECISIONS.md`, A4)
- [x] Lista tematów startowych z rozdziału 9 i poziomy Year
- [x] Edycja tematów i poziomów w ustawieniach
- [x] Klasy z poziomem i rokiem szkolnym
- [x] Poziom i rok zapisywane w notatce przy tworzeniu lub zmianie klasy
- [x] Przeniesienie starych tematów (wolny tekst) na listę tematów, z potwierdzeniem niepewnych przypadków
- [x] Przypisywanie tematu do istniejących notatek, także wielu naraz
- [x] Pliki tłumaczeń `en` i `pl` dla nowych ekranów; stare teksty przenoszone stopniowo

**Gotowe, gdy:** wszystkie stare notatki otwierają się jak dawniej, mają temat i poziom albo są na liście "Do uporządkowania".

### Etap 2. Tryb lekcji z notatkami

- [x] Zakładka Lesson z wyborem tematu i poziomu (oraz skrótem przez klasę)
- [x] Sekcja My notes: notatki z tego tematu i poziomu, także z zeszłych lat, z podpisem klasy i roku
- [x] New note: przejście do Notes z wpisanym tematem, klasa wybierana jak zawsze
- [x] "Skopiuj jako nową"
- [x] Miejsce na gry, na razie puste, z jednym zdaniem

**Gotowe, gdy:** Łukasz wybiera temat i poziom, widzi stare notatki i tworzy nową, która po ponownym otwarciu trybu lekcji jest na swoim miejscu.

### Etap 3. Katalog gier (główny produkt)

- [x] Gry online z `number_line` i `math_graph` skopiowane do `games/<id>/` z plikami `game.json` (robi AI)
- [x] Zakładka Games: kafelki i filtry
- [x] Podstrona gry: podgląd, nagranie z zasadami, warianty na poziomy, pliki do pobrania (ZIP i pojedynczo)
- [x] Przycisk Play: gra online w odizolowanej ramce
- [x] Panel gier dla admina: dodawanie gier do druku, wariantów i plików (przeciąganie z dysku)
- [x] Lista kontrolna gotowości przy grze do druku
- [x] Sekcja Games w trybie lekcji, z propozycjami według tematu i poziomu wariantu
- [x] Dziennik testów

**Gotowe, gdy:** gry online uruchamiają się jednym kliknięciem, Łukasz sam dodał przez panel jedną grę do druku z plikami, a w trybie lekcji widać pasujące gry.

**Tu zrób przerwę.** Łukasz używa aplikacji przez tydzień na prawdziwych lekcjach i spisuje, co przeszkadza. Poprawki przed dalszą budową.

### Etap 4. Materiały i strona klasy (tylko admin)

**Zakres zmniejszony (decyzja B23).** To część tylko dla Łukasza, a biblioteka niezależna od klas nie ułatwiłaby mu pracy. Materials zostaje panelem strony klasy.

- [x] Zakładka Materials: wiele plików naraz, linki, filmy, gry online z listy, notatki z notesu; zmiana typu Notes ↔ Worksheet
- [x] Strona klasy dla uczniów: jasna, notatki i karty pracy wyraźnie różne; linki bez zmian
- [x] Kopia wpisu na stronę innej klasy jednym wyborem (⧉ przy wpisie): ten sam dział, plik skopiowany

Przeniesione do IDEAS.md: biblioteka materiałów z tematem i Year, sekcja Materials w trybie lekcji, wersje i role plików, talie zadań z PDF.

### Etap 5. Sesje na żywo

- [ ] Start live session przy grze online, kod dla uczniów
- [ ] Strona `/play`: kod i nick, bez kont
- [ ] Meldunki z gry przez ramkę (`postMessage`) do serwera, na początek w jednej grze (np. Walker)
- [ ] Ekran nauczyciela: gracze, postęp, dobre i złe odpowiedzi na żywo; podsumowanie po sesji
- [ ] Automatyczne kasowanie danych sesji po 30 dniach

**Gotowe, gdy:** Łukasz prowadzi sesję z prawdziwą klasą na jednej grze i widzi postęp każdego ucznia na żywo.

### Etap 6. Wygoda

- [ ] Wyszukiwarka notatek (i dla admina materiałów)
- [ ] Archiwizacja zamiast usuwania
- [ ] Przejście na nowy rok szkolny: nowe klasy, stare notatki zachowują swój poziom i rok
- [ ] Poprawki z listy Łukasza

**Gotowe, gdy:** notatkę z zeszłego miesiąca da się znaleźć w 5 sekund.

### Etap 7. Gotowość do subskrypcji

- [ ] `canAccess`; dostęp do gier, wariantów i plików według planu
- [ ] Logowanie dla wielu nauczycieli (obecne Google, bez listy dozwolonych adresów, ale z kontem `free` na start)
- [ ] Limit miejsca na konto (obrazki i import PDF w notatkach) z czytelnym komunikatem
- [ ] Podgląd jako plan darmowy i pro
- [ ] Testy: użytkownik A nie widzi danych użytkownika B ani narzędzi admina, także po wpisaniu adresu ręcznie
- [ ] Pusty moduł `billing`
- [ ] Automatyczna codzienna kopia bazy poza serwerem (np. Hetzner Object Storage); ręczna kopia raz w tygodniu wystarcza tylko, dopóki są same dane Łukasza
- [ ] Eksport danych do ZIP

**Gotowe, gdy:** testowe konto darmowe widzi dokładnie to, co powinno, i nic więcej.

### Etap 8. Decyzja o sprzedaży

**Nie zaczynaj bez wyraźnej zgody Łukasza.** Warunki:

- Łukasz używa aplikacji co tydzień przez co najmniej 2 miesiące
- co najmniej 3 gry mają status `ready`
- inny nauczyciel poprowadził grę bez pomocy Łukasza
- sprawdzono domenę i znaki towarowe dla nazwy

Dopiero wtedy: strona publiczna, operator płatności, regulamin, przegląd bezpieczeństwa.

---

## 9. Tematy startowe

Lista robocza do poprawienia przez Łukasza. Poziomy przypisze sam.

| slug | EN | PL | area |
|---|---|---|---|
| number-line | Number line | Oś liczbowa | number |
| negative-numbers | Negative numbers | Liczby ujemne | number |
| order-of-operations | Order of operations | Kolejność działań | number |
| factors-multiples | Factors and multiples | Dzielniki i wielokrotności | number |
| prime-numbers | Prime numbers | Liczby pierwsze | number |
| simplifying-fractions | Simplifying fractions | Skracanie ułamków | number |
| adding-fractions | Adding and subtracting fractions | Dodawanie i odejmowanie ułamków | number |
| multiplying-fractions | Multiplying and dividing fractions | Mnożenie i dzielenie ułamków | number |
| decimals | Decimals | Ułamki dziesiętne | number |
| rounding | Rounding and estimation | Zaokrąglanie i szacowanie | number |
| percentages | Percentages of amounts | Obliczanie procentu z liczby | number |
| percentage-change | Percentage change | Zmiana procentowa | number |
| ratio-proportion | Ratio and proportion | Stosunek i proporcja | number |
| powers | Powers | Potęgi | number |
| roots | Roots | Pierwiastki | number |
| standard-form | Standard form | Notacja wykładnicza | number |
| algebraic-expressions | Algebraic expressions | Wyrażenia algebraiczne | algebra |
| expanding-factorising | Expanding and factorising | Mnożenie sum i wyłączanie przed nawias | algebra |
| linear-equations | Linear equations | Równania liniowe | algebra |
| inequalities | Inequalities | Nierówności | algebra |
| rearranging-formulae | Rearranging formulae | Przekształcanie wzorów | algebra |
| sequences | Sequences | Ciągi | algebra |
| coordinates | Coordinates | Układ współrzędnych | algebra |
| straight-line-graphs | Straight-line graphs | Wykresy funkcji liniowych | algebra |
| angles | Angles | Kąty | geometry |
| triangles-quadrilaterals | Triangles and quadrilaterals | Trójkąty i czworokąty | geometry |
| area-perimeter | Area and perimeter | Pole i obwód | geometry |
| pythagoras | Pythagoras' theorem | Twierdzenie Pitagorasa | geometry |
| circles | Circles | Koło i okrąg | geometry |
| volume-surface-area | Volume and surface area | Objętość i pole powierzchni | geometry |
| averages | Averages and range | Średnia, mediana, rozstęp | statistics |
| charts-data | Charts and data | Diagramy i dane | statistics |
| probability | Probability | Prawdopodobieństwo | statistics |

---

## 10. Gotowe polecenia dla AI

**Start:**

> Przeczytaj cały plik MATHDESK_PLAN.md. Wykonaj tylko Etap 0. Nie zmieniaj działania aplikacji. Na koniec pokaż mi AUDIT.md i napisz prostym językiem, co znalazłeś i jakie decyzje muszę podjąć.

**Kolejny etap:**

> Przeczytaj MATHDESK_PLAN.md, AUDIT.md i DECISIONS.md. Wykonaj Etap [numer]. Najpierw pokaż krótki plan zmian i poczekaj na moją zgodę. Po skończeniu wypisz, co mam kliknąć, żeby sprawdzić, że działa.

**Gdy coś się zepsuje:**

> Po ostatniej zmianie nie działa: [co]. Spodziewałem się: [co]. Znajdź przyczynę, zanim zaczniesz poprawiać. Nie zmieniaj niczego poza tym błędem.

**Kontrola przed końcem etapu:**

> Sprawdź kryterium "Gotowe, gdy" dla tego etapu. Potwierdź, że stare notatki się otwierają i kopia danych jest aktualna. Wypisz uczciwie, czego nie udało się sprawdzić.

---

## 11. Decyzje dla Łukasza

AI pyta o nie w podanym etapie, nie wcześniej.

1. ~~**Etap 0:** tylko Twój komputer czy też szkoła?~~ Rozstrzygnięte: także szkoła, logowanie już jest.
2. **Etap 1:** które Years wpisać na start i jaki poziom mają obecne klasy? (Poziomy to angielskie Years, rozstrzygnięte.)
3. **Etap 3:** gdzie trzymać nagrania z zasadami gier: link do YouTube czy pliki? Jakie warianty na poziomy mają gry online?
4. ~~**Etap 4:** czy przenieść obecne wpisy strony klasy do biblioteki automatycznie?~~ Nieaktualne: biblioteki nie budujemy (B23).
5. **Etap 5:** na której grze zacząć sesje na żywo?
6. **Etap 8:** nazwa, cena, operator płatności.
