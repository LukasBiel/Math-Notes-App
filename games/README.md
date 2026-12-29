# Gry online

Każda gra ma swój folder `games/<id>/` z plikiem `game.json` i plikami gry (wejście: `entry`, zwykle `index.html`).

- Serwer wydaje je pod adresem `/play/<id>/…` z nagłówkiem `Content-Security-Policy: sandbox allow-scripts`, a aplikacja osadza je w ramce `sandbox="allow-scripts"`. Gra nie ma dostępu do notatek ani do logowania.
- Przy starcie serwer dopisuje do katalogu gier w bazie każdą nową grę z `game.json`. Potem opis, warianty i widoczność zmienia się w panelu gier (zmiany w `game.json` nie nadpisują panelu).
- `games.html` w tym folderze: link „← Games” z gier zamyka okno gry w aplikacji.

Skąd są pliki (kopie z 29.12.2026, bez zmian w kodzie gier):

| Folder | Źródło |
|---|---|
| `number-line` | `number_line/index.html` (repo `number-line`) |
| `walker` | `number_line/walker.html` |
| `solver` | `number_line/solver.html` |
| `triangles` | `number_line/triangles.html` |
| `through-the-stars` | repo `line-graphs` (GitHub Pages: lukasbiel.github.io/line-graphs), `index.html` z 29.12.2026 |
| `quadrilaterals` | nowa gra (Quadrilateral Lab), zrobiona 29.12.2026 na wzór Triangle Lab |
| `math-facts` | nowa gra (Math Facts), zrobiona 29.12.2026. Tematy w adresie: `?topics=times,powers,roots,fdp,divisibility,pythagoras,area,formulas,units` (bez parametru: wszystkie). Dodatki, domyślnie wyłączone: `?extras=times-12,pow2-10,triples-big,div-11,area-units` |
| `interpolate` | `math_graph/` (repo `interpolate`): `index.html`, `engine.js`, `keyboard.js`, `levels.js`, `scoring_data.js` (wersja z dysku, nowsza niż w gicie), `sketch.js`, `style.css` |
