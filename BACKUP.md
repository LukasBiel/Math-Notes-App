# Kopia zapasowa

## Co trzeba chronić

**Wszystko jest w jednej bazie Postgres w Coolify**: notatki, klasy, obrazki, strona klasy razem z plikami. Kod jest na GitHubie, więc kopia kodu jest. **Kopia bazy = kopia wszystkiego.**

Kopie w przeglądarkach (IndexedDB) to tylko zapas awaryjny. Mają notatki z danego komputera, ale nie mają plików strony klasy.

Stan: ☑ kopia codzienna włączona (`daily`, ok. 00:00 UTC) · ☑ kopia ręczna zrobiona · ☑ odtworzenie sprawdzone (28.12.2026) · ☐ kopia poza serwerem

---

## 1. Włączenie codziennej kopii w Coolify (jednorazowo, ~3 min)

1. Coolify → projekt → zasób **PostgreSQL** (baza notesu, nie aplikacja).
2. Zakładka **Backups** → **+ Add** (scheduled backup).
3. Frequency: `0 3 * * *` (codziennie o 3:00) albo `daily`.
4. Number of backups to keep locally: **14**.
5. Zapisz. Na liście pojawi się zaplanowana kopia.

## 2. Kopia ręczna

1. W tej samej zakładce **Backups** kliknij **Backup Now**.
2. Po chwili w historii (Executions) pojawi się wpis ze statusem *Success* i rozmiarem pliku.
3. Kliknij **Download** i zapisz plik na swoim komputerze, np. w `C:\Users\lukas\Backups\notatnik\`. Plik ma nazwę w rodzaju `pg-dump-postgres-1767000000.dmp`.

Pierwsza kopia: 28.12.2026, 15,4 MB, zapisana w `C:\Users\lukas\Backups\Notatnik_matma\`.

## 3. Sprawdzenie odtworzenia lokalnie (~10 min)

Kopia, której nie odtworzyliśmy, to tylko nadzieja. Sprawdzamy na Twoim komputerze, bez dotykania serwera.

Potrzebny jest **Docker Desktop**. Jest zainstalowany, wystarczy go uruchomić z menu Start. Potem w terminalu, w folderze z pobranym plikiem:

```powershell
# 1. pusty Postgres na chwilę (wersja taka jak w Coolify; numer widać w polu "Image" bazy, np. postgres:18; **kopia z Coolify wymaga wersji 17 lub nowszej**, wersja 16 jej nie odczyta)
docker run -d --name nm-restore -e POSTGRES_PASSWORD=test -p 55432:5432 postgres:18

# 2. wgraj kopię (podmień nazwę pliku)
docker cp .\pg-dump-postgres-XXXX.dmp nm-restore:/tmp/b.dmp
docker exec nm-restore createdb -U postgres restored
docker exec nm-restore pg_restore -U postgres -d restored --no-owner /tmp/b.dmp

# 3. czy dane są na miejscu
docker exec nm-restore psql -U postgres -d restored -c "select tbl, count(*) from records where not deleted group by tbl"
docker exec nm-restore psql -U postgres -d restored -c "select count(*) as wpisy_strony from site_items"
```

Wynik z kroku 3 powinien pokazać liczby klas, notatek (`notes`), treści (`docs`) i obrazków zbliżone do tego, co widzisz w notesie.

**Najprostszy test na oko:** uruchom notes lokalnie na odtworzonej bazie i otwórz stronę klasy:

```powershell
$env:DATABASE_URL = "postgres://postgres:test@localhost:55432/restored"; npm run dev
```

Potem otwórz http://localhost:5173/site. Powinny być Twoje klasy i materiały jak na serwerze.

Sprzątanie po teście: `docker rm -f nm-restore`.

> Jeśli plik z Coolify kończy się na `.sql` zamiast `.dmp`, w kroku 2 zamiast `pg_restore …` użyj:
> `docker exec nm-restore psql -U postgres -d restored -f /tmp/b.dmp`

## 4. Kopia poza serwerem

Kopie z punktu 1 leżą **na tym samym serwerze Hetznera** co baza. Chronią przed błędem w aplikacji albo przypadkowym usunięciem. Nie chronią przed awarią serwera. Do wyboru (decyzja w `DECISIONS.md`):

- **ręcznie:** raz w tygodniu *Download* najnowszej kopii na swój komputer (za darmo, trzeba pamiętać);
- **automatycznie do S3** (np. Hetzner Object Storage): w Coolify *Settings → S3 Storages* dodajesz magazyn, a przy kopii zaznaczasz *Save to S3*. To płatna usługa, kilka euro miesięcznie.

## 5. Awaria: przywrócenie na serwerze

Robimy to tylko w razie utraty danych, i najlepiej razem.

1. Najpierw zrób **Backup Now** obecnego stanu, nawet zepsutego.
2. Zatrzymaj aplikację notesu w Coolify, żeby nic nie pisała do bazy.
3. Przywróć wybraną kopię: w Coolify, w zakładce bazy, jest opcja importu kopii (*Import Backup*); alternatywnie `pg_restore --clean` przez terminal bazy.
4. Uruchom aplikację.
5. Na każdym komputerze z notesem **wyloguj się i zaloguj ponownie**. Wtedy przeglądarka wyśle na serwer wszystko, co ma, a nowsze notatki wygrają ze starszymi z kopii. Bez tego notatki zmienione po dacie kopii mogłyby nie wrócić na serwer.

---

## Historia sprawdzeń

| Data | Co | Wynik |
|---|---|---|
| 28.12.2026 | ręczna kopia (15,4 MB) odtworzona lokalnie w postgres:18 | ✅ bez błędów: 4 klasy, 22 notatki (+9 w koszu), 43 obrazki, strona klasy grade-9 z 2 PDF otwiera się; ostatnia zmiana w kopii: 18.12.2026 |
