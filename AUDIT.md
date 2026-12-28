# AUDIT: stan projektu (Etap 0, 28 grudnia 2026)

Opis tego, co jest, a nie tego, co ma być. Plan rozbudowy: `MATHDESK_PLAN.md`. Propozycje zmian: `DECISIONS.md`.

---

## 1. W skrócie

Notes to jedna aplikacja internetowa: **przeglądarka + mały serwer + Postgres**.

- Wszystko, co rysujesz, zapisuje się **najpierw w przeglądarce** (IndexedDB). Notes działa bez internetu, póki strona jest otwarta.
- Po zalogowaniu przeglądarka co chwilę wymienia zmiany z serwerem. Serwer trzyma kopię w Postgresie.
- Ten sam serwer wydaje **stronę klasy dla uczniów** (`/site`).
- Wdrożenie: GitHub → Coolify na Hetznerze (Dockerfile), baza Postgres w Coolify.

## 2. Technologia

| Część | Czym | Gdzie w kodzie |
|---|---|---|
| Ekran (frontend) | React 19 + TypeScript, budowany przez Vite | `src/` |
| Stan ekranu | Zustand (zapamiętuje ustawienia w przeglądarce) | `src/ui/store.ts` |
| Płótno do rysowania | własny silnik na Canvas 2D, `perfect-freehand` do kresek | `src/engine/` |
| Zapis w przeglądarce | IndexedDB przez Dexie, baza `notatnik` (wersja 3) | `src/data/db.ts` |
| Synchronizacja | własna, "wygrywa nowsza zmiana" | `src/data/sync.ts`, `server/index.ts` |
| Serwer | Hono na Node 24 (pliki `.ts` uruchamiane bez kompilacji) | `server/` |
| Baza | Postgres (produkcja), PGlite (lokalnie, w folderze `.data/`) | `server/db.ts` |
| Logowanie | Google + lista dozwolonych adresów `ALLOWED_EMAILS` | `server/index.ts` |
| PDF | eksport: jsPDF; import: pdf.js | `src/pdf/` |

## 3. Uruchamianie

- **Lokalnie:** `npm run dev` → http://localhost:5173. Startuje ekran (Vite) i serwer (port 8787). Baza PGlite tworzy się sama. Bez Google działa przycisk *Dev sign-in*.
- **Sprawdzenie typów:** `npm run typecheck`. **Build:** `npm run build`.
- **Produkcja:** Coolify buduje `Dockerfile`; serwer na porcie 3000 wydaje też zbudowany ekran z `dist/`. Zmienne: `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `ALLOWED_EMAILS`, opcjonalnie `SITE_HOST`. Szczegóły w `DEPLOY.md`.
- Tabele w bazie tworzą się same przy starcie serwera (`create table if not exists`). Nie ma osobnego narzędzia do migracji.

## 4. Struktura folderów

```
server/
  index.ts      logowanie, synchronizacja, wydawanie ekranu
  db.ts         połączenie z bazą i tabele notesu
  site.ts       strona klasy: tabele, panel (/api/site), strony publiczne (/site)
src/
  data/         zapis w przeglądarce, synchronizacja, notatki i klasy, API strony klasy
  engine/       płótno: rysowanie, kształty, cyrkiel, przyciąganie, cofanie, skróty
  pdf/          eksport i import PDF
  ui/           okna i przyciski (React)
DEPLOY.md       wdrożenie
PLAN.md         pierwszy plan notesu (historyczny)
MATHDESK_PLAN.md  plan rozbudowy
etap0-test-tabletu.html  stary test tabletu, niepotrzebny do działania
```

Największy plik to `src/engine/board.ts` (~1900 linii): cała obsługa płótna.

## 5. Jak zapisują się dane

### W przeglądarce (IndexedDB)

| Tabela | Co trzyma |
|---|---|
| `classes` | klasy: `id`, `name`, `color`, `createdAt` (bez poziomu i roku szkolnego) |
| `notes` | opis notatki: tytuł, `classId`, `topic` (wolny tekst), `kind` (Lesson, Review, Quiz…), daty, kosz (`deletedAt`), widok kamery |
| `docs` | treść notatki: lista elementów (kreski, kształty, teksty, ramki, obrazki) |
| `images` | wklejone obrazki jako tekst `data:` (base64) |
| `tombstones` | ślady usunięć, żeby usunięcie dotarło na serwer |
| `kv` | drobne ustawienia synchronizacji |

### Na serwerze (Postgres)

| Tabela | Co trzyma |
|---|---|
| `users`, `sessions` | zalogowani i ich sesje (180 dni) |
| `records` | **wszystkie dane notesu w jednej tabeli**: kolumna `tbl` mówi, czy to klasa, notatka, treść czy obrazek; dane jako `jsonb`; `user_id` = właściciel |
| `site_sections` | działy na stronie klasy |
| `site_items` | wpisy strony klasy: notatka, plik, wideo, gra, link |
| `site_files` | pliki strony klasy, **trzymane w samej bazie** (kolumna `bytea`) |

### Synchronizacja

- Zmiana w przeglądarce dostaje znacznik "do wysłania" i czas.
- Około 1,5 s po zmianie, co 30 s, po powrocie do okna i po odzyskaniu sieci przeglądarka wysyła zmiany i pobiera cudze.
- Konflikt: wygrywa nowsza wersja **całej notatki**. Jeśli zmienisz tę samą notatkę na dwóch komputerach bez internetu, przetrwa tylko jedna wersja.
- Widok (powiększenie, pozycja) jest osobny dla każdego komputera.

## 6. Strona klasy

- Publiczna, bez logowania, niewidoczna w Google: `/site` (lista klas), `/site/<klasa>`, pliki `/site/f/<id>/<nazwa>`.
- Adres klasy powstaje z nazwy klasy w notesie (np. "7B" → `7b`). **Zmiana nazwy klasy zmienia link.**
- Panel "🌐 Class site" w notesie: działy, linki (tytuł z YouTube pobierany sam), pliki do 40 MB, przeciąganie, ukrywanie.
- Eksport PDF może od razu opublikować notatkę w dziale o nazwie tematu.
- Opcjonalnie osobny adres (`SITE_HOST`) przez własną domenę albo Netlify.

## 7. Słabe punkty

Od najważniejszych:

1. **Brak sprawdzonej kopii bazy.** To, co jest w Postgresie, istnieje tylko na jednym serwerze. Kopie w przeglądarkach są niepełne i przypadkowe. → `BACKUP.md`.
2. **Wgrywane pliki nie są sprawdzane pod kątem typu.** Rozmiar tak (40 MB), typ nie. Typ pliku podaje przeglądarka. Plik SVG lub HTML wgrany na stronę klasy otwiera się pod adresem aplikacji. Ryzyko jest małe, bo wgrywać może tylko zalogowany, ale plan (rozdział 7) wymaga sprawdzania.
3. **Strona nie otwiera się bez internetu.** Dane są lokalne, ale sama aplikacja nie jest zapisana w przeglądarce (brak service workera). Jeśli w szkole padnie sieć przed otwarciem strony, notes się nie otworzy. Otwarta karta działa dalej.
4. **Tabele strony klasy nie mają właściciela** (`owner_id`). Przy jednym użytkowniku to bez znaczenia, przed sprzedażą konieczne.
5. **Brak migracji bazy.** Tabele tylko się tworzą. Zmiana istniejącej tabeli (np. dodanie kolumny) wymaga nowego mechanizmu.
6. **Konflikt całej notatki** (patrz 5). Przy pracy na jednym komputerze naraz nie przeszkadza.
7. **Obrazki i pliki w bazie.** Wygodne, bo jedna kopia bazy obejmuje wszystko, ale baza będzie rosła. Przy kilku GB trzeba będzie to przemyśleć.
8. **Teksty ekranu wpisane na sztywno po angielsku.** Brak plików tłumaczeń.
9. **Nazwa aplikacji** "Notatnik Matma" jest wpisana w kilku miejscach. Plan chce `APP_NAME` w jednym miejscu.
10. **Drobiazgi:** wygasłe sesje nie są usuwane z bazy; brak testów automatycznych; serwer pobiera tytuły linków z dowolnego adresu (tylko dla zalogowanego).

Mocne strony: działa offline po otwarciu, autozapis, jedna baza na wszystko, logowanie bez własnych haseł, małe zależności.

---

## 8. Istniejące gry (poza repozytorium)

Przejrzałem pliki w `C:\Users\lukas`. Niczego nie zmieniałem.

### `number_line`: gry online (repo GitHub `number-line`)

| Plik | Co to | Uwagi |
|---|---|---|
| `games.html` | strona startowa z kafelkami gier | linkuje do `walker`, `solver`, `triangles` |
| `index.html` | Number Line: oś liczbowa | |
| `walker.html` | Number Line Walker | kandydat na pierwszą sesję na żywo |
| `solver.html` | Equation Solver: równania krok po kroku | |
| `triangles.html` | Triangle Lab: konstrukcje na kratce, Pitagoras z kalkulatorem | |

- Każda gra to **jeden plik HTML**, bez instalacji. Po angielsku.
- Z zewnątrz pobierają tylko czcionki Google.
- Postęp i ustawienia zapisują w `localStorage`, zawsze w `try/catch`.
- **Osadzenie bez zmian: tak.** W odizolowanej ramce (`sandbox` bez dostępu do aplikacji) `localStorage` jest zablokowany. Gry działają, ale nie pamiętają postępu między wejściami. Do sesji na żywo i tak dojdzie kilka linijek `postMessage`.

### `math_graph`: Interpolate (repo GitHub `interpolate`)

- Gra z wykresami funkcji: wpisujesz wzór, ludzik jedzie po wykresie, zbiera punkty i omija przeszkody.
- Kilka plików: `index.html` + `engine.js`, `sketch.js`, `levels.js`, `keyboard.js`, `style.css`.
- Biblioteki p5.js i math.js pobiera z internetu (cdnjs). Interfejs po polsku (`lang="pl"`).
- W folderze leżą pliki robocze (`levels_fixed.js`, `fix_levels.js`, `clean_syntax.js`, `plan`, `plan.txt`). Przed podpięciem trzeba ustalić, które są aktualne.
- **Osadzenie bez zmian: tak**, jako folder. Wymaga internetu przez biblioteki z cdnjs (można je później dołączyć lokalnie).

### `kolko-milionerzy`: gry do druku i na lekcję (**bez gita**)

| Pliki | Co to | Języki |
|---|---|---|
| `index.html`, `grade7.html` | Matematyczny milion / Maths Millionaire: gra na lekcję | PL, EN (Grade 7) |
| `karteczki*.html/.pdf`, `cards-*.html/.pdf` | karteczki do milionerów | PL, EN |
| `bitwa*.html/.pdf`, `battleship-en.pdf` | Bitwa morska z zadaniami (też wersja 5×5) | PL, EN |
| `sanie.html`, `sanie*.pdf`, `santas-sleigh-en.pdf` | Sanie Mikołaja: gra planszowa | PL i EN w jednym pliku (`?en` w adresie) |

- To głównie **materiały do druku**: HTML jest źródłem, PDF gotowym wydrukiem.
- **Ten folder nie ma gita ani kopii.** Jeśli dysk padnie, przepadnie.
- Do katalogu gier pasują jako gry `game_print` z plikami (PDF) i wariantami językowymi. `sanie.html` już przełącza język parametrem w adresie, czyli tak, jak plan chce przekazywać ustawienia.

### Inne foldery

- `plaszowki` i `board_game` należą do innego repozytorium (`board-game-filter`, inny autor). To nie są gry do katalogu, pomijam.
- Gier z planu "do dodania na start" (Life Simulator, aukcja z procentami, licytacja w ciemno, geometria w układzie współrzędnych) **nie znalazłem** w tych folderach. Pewnie są gdzie indziej albo jeszcze nie istnieją jako pliki.
