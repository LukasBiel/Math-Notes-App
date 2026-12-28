# Decyzje

Miejsca, w których plan (`MATHDESK_PLAN.md`) nie pasuje do obecnego kodu, z propozycją. Część A potrzebuje Twojej zgody. Część B to drobiazgi, które wybrałem sam; możesz je zmienić.

Przy każdym punkcie z części A dopisz: **OK** albo co zmienić.

---

## A. Do akceptacji

### A1. Gdzie trzymać nowe dane: dwa rodzaje

**Problem.** Plan opisuje tabele jak w zwykłej bazie (Topic, Level, Material…). Notes trzyma swoje dane inaczej: w przeglądarce, a na serwerze wszystko leży w jednej tabeli `records` jako dokumenty JSON. Dzięki temu działa bez internetu.

**Propozycja.** Podział według pytania "czy to jest potrzebne bez internetu na lekcji?":

| Dane | Gdzie | Dlaczego |
|---|---|---|
| tematy, poziomy (Years), klasy z poziomem i rokiem, pola tematu i poziomu w notatkach | jak dotąd: przeglądarka + `records` | notes i tryb lekcji z notatkami muszą działać offline; zero zmian w bazie |
| materiały, pliki, gry, warianty, strona klasy, sesje na żywo | zwykłe tabele na serwerze | pliki i tak są na serwerze; potrzebne jest wyszukiwanie, `owner_id` i kontrola dostępu (`canAccess`) |

Skutek: Etap 1 i 2 nie zmieniają struktury Postgresa w ogóle. Nowe tabele dochodzą dopiero w Etapie 3.

### A2. Biblioteka materiałów wyrasta ze strony klasy

**Problem.** Strona klasy ma już tabele `site_items` i `site_files`. Plan chce osobnej biblioteki `Material` z publikacją na stronie klasy.

**Propozycja (Etap 3).**
- `site_files` → staje się magazynem plików (`MaterialFile`, `storage_key` = id pliku).
- Nowa tabela `materials` (temat, poziom, typ, prawa, status…).
- `site_items` zostaje jako "co jest opublikowane na której stronie klasy". Wpis wskazuje materiał albo, jak dziś, link lub notatkę.
- Obecne wpisy strony klasy dostają materiał w bibliotece. Linki dla uczniów się nie zmieniają.

### A3. Pliki zostają w bazie (na razie)

**Problem.** Plan mówi o "prywatnym magazynie plików" z `storage_key`. Dziś pliki leżą w Postgresie.

**Propozycja.** Zostawić w bazie, dopóki baza nie przekroczy ok. 5 GB. Zaleta: **jedna kopia bazy chroni wszystko** (`BACKUP.md`). Dostęp i tak sprawdza serwer. Przeniesienie na dysk później to zmiana w jednym miejscu (zapis i odczyt pliku).

### A4. Migracje bazy

**Problem.** Plan chce migracji, które da się cofnąć. Serwer umie dziś tylko tworzyć brakujące tabele.

**Propozycja.** Folder `server/migrations/` z plikami `001_nazwa.sql`. Do tego tabela `schema_migrations`, która pamięta, które pliki już wykonano. Każda migracja ma też plik cofający. Przed każdą: kopia z `BACKUP.md`. Wprowadzam to przy pierwszej potrzebie (Etap 3, ewentualnie `owner_id` w Etapie 1).

### A5. `owner_id` w tabelach strony klasy już w Etapie 1

Tak jak w planie. Kolumna `owner_id` z wartością = Twoje konto, dla istniejących wpisów też. Panel i zapytania filtrują po właścicielu. Strona publiczna działa jak dotąd.

### A6. Sprawdzanie typu wgrywanych plików

**Problem.** Dziś sprawdzany jest tylko rozmiar (AUDIT, słaby punkt 2).

**Propozycja.** Lista dozwolonych typów: PDF, obrazy (PNG, JPG, GIF, WEBP; **bez SVG**), Word, Excel, PowerPoint, wideo MP4 i WEBM, ZIP. Typ sprawdzany po zawartości pliku, nie po nazwie. Do tego nagłówek blokujący zgadywanie typu przez przeglądarkę. To mała poprawka bezpieczeństwa. **Proponuję zrobić ją w Etapie 1**, mimo że to zmiana działania (inny plik po prostu się nie wgra, z komunikatem).

### A7. Stały adres strony klasy

**Problem.** Adres `/site/7b` powstaje z nazwy klasy. Zmiana nazwy zmienia link, który uczniowie już mają.

**Propozycja.** W Etapie 1 klasa i tak dostaje nowe pola (poziom, rok). Dochodzi też pole `slug`: zapisane przy pierwszym użyciu, edytowalne ręcznie, niezmieniane przy zmianie nazwy.

### A8. Tematy: obecna lista podpowiedzi a lista z planu

**Problem.** Dziś temat to wolny tekst, a podpowiedzi pochodzą z innej listy niż rozdział 9 planu. Są tam np. Functions, Quadratic functions, Trigonometry, Logarithms, Derivatives, których w rozdziale 9 nie ma.

**Propozycja.** Lista startowa = rozdział 9 + tematy, których **naprawdę użyłeś** w notatkach. Te drugie wyciągnę automatycznie w Etapie 1 i pokażę do potwierdzenia. Stara lista podpowiedzi znika.

### A9. Zakładki: cztery czy pięć

**Problem.** Rozdział 1 mówi o czterech zakładkach, Etap 1 wymienia pięć (z Settings).

**Propozycja.** Cztery zakładki u góry: **Games · Lesson · Notes · Materials**. Ustawienia (tematy, poziomy, klasy) pod ikoną ⚙ w rogu, nie jako zakładka. Każda zakładka ma swój adres (`/games`, `/lesson`, `/notes`, `/materials`), żeby dało się ją dodać do zakładek przeglądarki. Stary adres `/` otwiera Notes jak dziś.

### A10. Kopia poza serwerem

Kopie Coolify leżą na tym samym serwerze (`BACKUP.md`, punkt 4). Wybierz:
- **(a)** ręczne pobieranie raz w tygodniu, za darmo;
- **(b)** automatycznie do Hetzner Object Storage, kilka euro miesięcznie (płatne, więc pytam).

Moja rada: na razie (a), a (b) przed Etapem 7.

### A11. Gra `kolko-milionerzy` bez kopii

Folder z Milionerami, Bitwą morską i Saniami nie ma gita ani kopii (AUDIT, rozdział 8).

**Propozycja:** założyć w nim git i wypchnąć do **prywatnego** repo na Twoim GitHubie. To publikacja poza komputerem, więc tylko za Twoją zgodą.

---

## B. Drobiazgi wybrane przeze mnie

| # | Decyzja | Dlaczego |
|---|---|---|
| B1 | Tłumaczenia (`en`, `pl`) tylko w nowych ekranach; stare teksty przenoszone przy okazji zmian | przeniesienie wszystkiego naraz to dużo ryzyka i zero korzyści dla Ciebie teraz |
| B2 | `APP_NAME` w jednym pliku konfiguracji ekranu, dodane w Etapie 1 | wymóg planu, prosto |
| B3 | Poziom notatki trzymany jako `levelId` + `schoolYear` w opisie notatki; stary `topic` (tekst) zostaje obok `topicId` jako zapas | stare notatki i stare wersje aplikacji na innym komputerze dalej działają |
| B4 | Rodzaj notatki (Lesson, Review, Quiz…) zostaje bez zmian | plan go nie rusza, a jest przydatny |
| B5 | Gry osadzane w ramce `sandbox` bez dostępu do aplikacji; gry nie zapamiętają wtedy postępu (`localStorage`) | bezpieczeństwo ważniejsze; postęp w sesjach na żywo i tak trzyma serwer |
| B6 | `PLAN.md` i `etap0-test-tabletu.html` przeniesione do `docs/archive/` w Etapie 1 | porządek; nic z nich nie korzysta |
| B7 | Wygasłe sesje logowania usuwane przy starcie serwera | drobna higiena bazy |
| B8 | Zapis aplikacji w przeglądarce do pracy bez sieci (service worker) → `IDEAS.md` | przydatne w szkole, ale spoza planu |
