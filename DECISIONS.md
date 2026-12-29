# Decyzje

Każdy punkt ma oznaczenie, kogo dotyczy:

- **[produkt]**: to, co kiedyś dostaną inni nauczyciele (notes, gry, tryb lekcji, konta, subskrypcja); budujemy z myślą o wielu kontach;
- **[admin]**: narzędzia tylko dla Łukasza (strona klasy, biblioteka materiałów, panel gier); wystarczy, że działa dla jednej osoby.

Stan 28.12.2026: część A przyjęta (Łukasz rozstrzygnął A2 i A10, resztę zostawił do mojej decyzji). Część B to drobiazgi, które wybrałem sam. Wszystko można zmienić, jeśli coś nie zagra w działaniu.

---

## A. Przyjęte

### A1. [produkt] Notatki, klasy, tematy i poziomy zostają tam, gdzie dziś są notatki

**O co chodzi.** Notes zapisuje wszystko najpierw w przeglądarce, a potem wysyła na serwer. Dzięki temu działa na lekcji nawet bez internetu. Na serwerze leży to w jednej tabeli (`records`), a każdy wiersz ma właściciela (`user_id`), więc już dziś jest gotowe na wiele kont.

**Propozycja.** Tematy, poziomy (Years), klasy z poziomem i rokiem oraz temat i poziom w notatce zapisujemy tak samo jak notatki. W praktyce: Etapy 1 i 2 nie zmieniają struktury bazy, więc nie ma ryzyka dla Twoich notatek.

Gry, pliki gier, biblioteka i strona klasy to osobne, zwykłe tabele na serwerze.

### A2. [produkt] Gry online jako część aplikacji

**Propozycja.** Kopiuję Twoje gry online (Number Line, Walker, Solver, Triangle Lab, Interpolate) do folderu `games/` w repozytorium notesu. Serwer wydaje je jak resztę aplikacji, a Play otwiera je w odizolowanej ramce.

- Zalety: nie zajmują miejsca w bazie, nowa wersja gry to zwykły commit, działają u każdego nauczyciela.
- ⚠️ Repozytorium `Math-Notes-App` na GitHubie jest **publiczne** (sprawdziłem). Każdy może dziś przeczytać i skopiować kod notesu, a po tym kroku także kod gier. Skoro chcesz to sprzedawać, proponuję zmienić je na **prywatne**: GitHub → repozytorium → Settings → General → Danger Zone → Change visibility. Coolify dalej będzie działał, ale może poprosić o ponowne połączenie z GitHubem. Zrób to przed Etapem 3. To samo dotyczy repozytoriów `number-line` i `interpolate`, jeśli są publiczne.
- ✅ 28.12.2026: `Math-Notes-App` jest już prywatne. Repozytoria gier Łukasz zmieni później.

### A3. [admin] Pliki, które wrzucasz Ty, zostają w bazie

**O co chodzi.** Pliki strony klasy (i później gier do druku) są dziś zapisane w samej bazie. Cała baza waży 15 MB.

**Propozycja.** Zostawić tak. Jedna kopia bazy chroni wtedy wszystko naraz. Problem z miejscem pojawiłby się dopiero przy kilku GB plików, a tyle sam nie wrzucisz szybko. Inni nauczyciele plików nie wrzucają, więc ten temat ich nie dotyczy.

### A4. [produkt] Zmiany w bazie przez ponumerowane pliki

**O co chodzi.** Dziś serwer umie tylko utworzyć brakującą tabelę. Kiedy trzeba zmienić istniejącą tabelę (np. dodać kolumnę), potrzebny jest porządny sposób.

**Propozycja.** Każda zmiana bazy to osobny plik `server/migrations/001_….sql` z opisem i z drugim plikiem, który ją cofa. Baza pamięta, które pliki już wykonała. Przed każdą zmianą: kopia według `BACKUP.md`.

### A5. [produkt] Role: admin i nauczyciel, już w Etapie 1

**Propozycja.** Konto dostaje rolę: Ty jesteś `admin`, przyszli nauczyciele `teacher`. Strona klasy, biblioteka i panel gier są widoczne i dostępne tylko dla admina. Serwer też to sprawdza, nie tylko ukrywa przycisk. Do tabel strony klasy dochodzi właściciel (`owner_id`).

### A6. [admin] Sprawdzanie typu wrzucanych plików

**O co chodzi.** Dziś serwer sprawdza tylko rozmiar pliku. Plik z ukrytym kodem (np. SVG albo HTML) mógłby się otworzyć jako strona pod adresem notesu. Wrzucasz tylko Ty, więc ryzyko jest małe, ale to tania poprawka.

**Propozycja (Etap 1).** Dozwolone: PDF, zdjęcia (PNG, JPG, GIF, WEBP), Word, Excel, PowerPoint, MP4, ZIP. Inny plik się nie wgra, z komunikatem.

### A7. [admin] Stały adres strony klasy

**O co chodzi.** Adres `/site/grade-9` powstaje z nazwy klasy. Gdy zmienisz nazwę klasy, link, który mają uczniowie, przestanie działać.

**Propozycja (Etap 1).** Adres zapisuje się raz i nie zmienia przy zmianie nazwy. W razie potrzeby można go zmienić ręcznie.

### A8. [produkt] Lista tematów

**O co chodzi.** Dziś temat to wolny tekst. Plan ma listę tematów w rozdziale 9.

**Propozycja.** Lista startowa = rozdział 9 + tematy, których naprawdę użyłeś w notatkach. Te drugie wyciągnę automatycznie i pokażę Ci do potwierdzenia. Lista startowa jest wspólna dla wszystkich kont, a każdy nauczyciel może dopisać swoje tematy, widoczne tylko u niego.

### A9. [produkt] Zakładki

**Propozycja.** U góry: **Games · Lesson · Notes**, a u Ciebie dodatkowo **Materials**. Ustawienia pod ikoną ⚙. Każda zakładka ma swój adres (`/games`, `/lesson`, `/notes`), a stary adres otwiera Notes jak dziś.

### A10. Kopia poza serwerem

Codzienne kopie leżą na tym samym serwerze co baza. Chronią przed błędem, nie przed awarią całego serwera. Propozycja: na razie raz w tygodniu pobierasz najnowszą kopię na komputer (*Download* w Coolify, 15 MB), za darmo. Płatną automatyczną kopię w chmurze rozważymy przed wpuszczeniem innych nauczycieli.

✅ 28.12.2026: na razie ręcznie raz w tygodniu. **Przed pierwszym klientem obowiązkowo automatyczna kopia poza serwerem** (Etap 7).

---

## B. Drobiazgi wybrane przeze mnie

| # | Decyzja | Dlaczego |
|---|---|---|
| B1 | Tłumaczenia (`en`, `pl`) w nowych ekranach od razu; stare teksty przenoszone przy okazji zmian | przeniesienie wszystkiego naraz to duże ryzyko bez korzyści teraz |
| B2 | `APP_NAME` w jednym pliku, dodane w Etapie 1 | wymóg planu |
| B3 | W notatce dochodzą `topicId`, `levelId`, `schoolYear`; stary temat (tekst) zostaje obok jako zapas | stare notatki działają jak dawniej |
| B4 | Rodzaj notatki (Lesson, Review, Quiz…) zostaje | plan go nie rusza, a jest przydatny |
| B5 | Gry w ramce bez dostępu do aplikacji; nie zapamiętają postępu w przeglądarce | bezpieczeństwo; postęp w sesjach na żywo trzyma serwer |
| B6 | `PLAN.md` i `etap0-test-tabletu.html` przeniesione do `docs/archive/` | porządek |
| B7 | Wygasłe sesje logowania usuwane przy starcie serwera | higiena bazy |
| B8 | Katalog gier przed biblioteką materiałów (Etap 3 i 4 zamienione) | gry to główny produkt, biblioteka to narzędzie tylko dla Ciebie |
| B9 | Gry do druku z `kolko-milionerzy` nie są przenoszone automatycznie; wrzucisz je sam przez panel gier | Twoja decyzja |
| B10 | Zakładki w cienkim pasku (36 px) na samej górze, nie w panelu bocznym; panel boczny notatek widać tylko w Notes | zawsze w tym samym miejscu; w Games i Lesson panel notatek tylko by przeszkadzał |
| B11 | Język interfejsu wybierany w ⚙ (domyślnie English); na razie tłumaczą się tylko nowe ekrany | plan: `en` i `pl`, stare teksty stopniowo |
| B12 | Lista startowa tematów i Years jest w kodzie (`src/data/catalog.ts`) i kopiuje się do każdego konta; wpisy startowe mają stałe id i można je tylko ukryć, nie usunąć | działa offline, dwa komputery nie robią duplikatów, a nowy nauczyciel od razu ma gotową listę |
| B13 | Stare tematy o identycznej nazwie jak temat z listy przypisują się same; resztę potwierdzasz na liście „To tidy up”. Year starej notatki = Year klasy cofnięty o liczbę lat od utworzenia notatki | plan: niepewne przypadki do potwierdzenia; klasa „awansuje” co rok |
| B14 | Zmiana klasy notatki = nowy Year i rok szkolny z tej klasy | plan: zapis „przy tworzeniu lub zmianie klasy” |
| B15 | Tryb lekcji: temat i Year w adresie strony (działa Wstecz i zakładka w przeglądarce); zakładka Lesson wraca do ostatniej lekcji; Year na start z ostatniej lekcji albo ostatniej klasy; wybór tematu przy wybranym Year od razu otwiera lekcję | mniej kliknięć |
| B16 | „Skopiuj jako nową” pyta o klasę; kopia dostaje Year i rok szkolny tej klasy, stara notatka zostaje bez zmian. Notatki z innych Years tego tematu są pod spodem, najbliższy Year najpierw | plan 5.2 |
| B17 | Pliki gier online (/play/…) są dostępne bez logowania. Ramka odizolowana nie wysyła ciasteczek, więc gra z kilku plików (Interpolate) nie wczytałaby się po sprawdzeniu logowania. Prawdziwa blokada (podpisane linki) w Etapie 7 | gry i tak działają tylko w izolacji; kod gier to nie dane |
| B18 | Pliki gier do druku są w bazie, tak jak pliki strony klasy (kopia bazy obejmuje też je), limit 40 MB na plik | spójnie z obecnym rozwiązaniem; przeniesienie plików poza bazę to osobna decyzja |
| B19 | Nowa gra (online i do druku) jest ukryta przed innymi nauczycielami, dopóki admin nie zaznaczy „Visible to other teachers” | plan 6.7: publikacja ręcznie |
| B20 | `canAccess` w `server/access.ts`: admin wszystko; reszta według dostępu wariantu (Free/Pro); do czasu subskrypcji każdy ma plan Pro. Nowe warianty mają dostęp Pro | plan 6.1 |
| B21 | Tematy, Years, czas i hałas gier online w `game.json` wpisało AI na podstawie opisów gier – do sprawdzenia przez Łukasza w panelu gry | AI nie zna gier z lekcji |
| B22 | Rola i język wgrywanego pliku są zgadywane z nazwy (np. „key”, „klucz” → klucz odpowiedzi; „-en” → EN); można zmienić | mniej klikania przy wielu plikach |
| B23 | Etap 4 w małym zakresie: bez biblioteki materiałów. Materials zostaje panelem strony klasy, doszło kopiowanie wpisu do innej klasy (⧉). Kopia dostaje własną kopię pliku i trafia do działu o tej samej nazwie; kopia notatki nie jest już powiązana z notatnikiem (ponowna publikacja z notesu zmienia tylko oryginał) | decyzja Łukasza: to część tylko dla niego, biblioteka nie ułatwiłaby pracy |
| B24 | Strona klasy: zamiast „Latest” (3 ostatnie) sekcja „⭐ Now” z wpisami wyróżnionymi gwiazdką w Materials; bez wyróżnień sekcji nie ma. Wyróżniony wpis zostaje też w swoim dziale (z gwiazdką). Kopia do innej klasy nie przenosi wyróżnienia. Nowa kolumna `site_items.featured` (migracja 003) | decyzja Łukasza: uczniowie mają widzieć, na czym się skupić teraz |
