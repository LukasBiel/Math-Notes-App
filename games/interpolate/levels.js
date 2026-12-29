// Baza danych poziomow gry Interpolate - rozszerzona struktura

const LEVELS = [
    // =============== POZIOMY PODSTAWOWE ===============
    {
        id: 1,
        name: "Line",
        start: { x: -6, y: 0 },
        meta: { x: 6, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: 0 },
            { x: 0, y: 0 },
            { x: 3, y: 0 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')'],
        baseSpeed: 0.03,
        hint: "y = 0 (prosta linia)",
        viewRange: { xMin: -8, xMax: 8, yMin: -5, yMax: 5 }
    },
    {

        id: 2,
        name: "Slope",
        start: { x: -4, y: -1 },
        meta: { x: 4, y: 3 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 0 },
            { x: 0, y: 1 },
            { x: 2, y: 2 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')'],
        baseSpeed: 0.03,
        hint: "y = x/2",
        viewRange: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 }
    },
    {

        id: 3,
        name: "Bowl",
        start: { x: -3, y: 4.5 },
        meta: { x: 3, y: 4.5 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 2 },
            { x: 0, y: 0 },
            { x: 2, y: 2 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "x^2",
        viewRange: { xMin: -6, xMax: 6, yMin: -2, yMax: 6 }
    },
    {

        id: 4,
        name: "Two Worlds",
        start: { x: -6, y: 1 },
        meta: { x: 6, y: 4 },
        tolerance: 0.1,
        pickups: [
            { x: -4, y: 1 },
            { x: -1, y: 1 },
            { x: 2, y: 2 },
            { x: 4, y: 3 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        intervals: [
            { id: 0, min: -Infinity, max: 0, color: '#00ffff', label: 'x < 0' },
            { id: 1, min: 0, max: Infinity, color: '#ff00ff', label: 'x >= 0' }
        ],
        hint: "Funkcja musi byc ciagla w x=0!",
        viewRange: { xMin: -8, xMax: 8, yMin: -2, yMax: 6 }
    },

    {

        id: 5,
        name: "High jump",
        start: { x: -5, y: 0 },
        meta: { x: 5, y: 0 },
        tolerance: 0.1,
        pickups: [
        ],
        hazards: [
            { xMin: -1, xMax: 1, yMin: -6, yMax: 4 }
        ],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "Przebiegij gdy glaz nie spada!",
        viewRange: { xMin: -8, xMax: 8, yMin: -4, yMax: 4 }
    },
    {

        id: 6,
        name: "Flappy Bird",
        start: { x: -2, y: -1 },
        meta: { x: 6, y: -1 },
        tolerance: 0.1,
        pickups: [
            { x: 2, y: 3 },
        ],
        hazards: [
            { xMin: 1, xMax: 3, yMin: 4, yMax: 8 },
            { xMin: 1, xMax: 3, yMin: -6, yMax: 2 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "y = -x (zjazd przyspiesza!)",
        viewRange: { xMin: -4, xMax: 6, yMin: -4, yMax: 6 }
    },
    {

        id: 7,
        name: "Stairs",
        start: { x: -6, y: 0 },
        meta: { x: 6, y: 4 },
        tolerance: 0.1,
        pickups: [
            { x: -4, y: 0 },
            { x: -1, y: 2 },
            { x: 2, y: 2 },
            { x: 5, y: 4 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'pi'],
        baseSpeed: 0.03,
        intervals: [
            { id: 0, min: -Infinity, max: -2, color: '#00ffff', label: 'x < -2' },
            { id: 1, min: -2, max: 3, color: '#ffff00', label: '-2 <= x < 3' },
            { id: 2, min: 3, max: Infinity, color: '#ff00ff', label: 'x >= 3' }
        ],
        hint: "Trzy przedzialy - trzy funkcje!",
        viewRange: { xMin: -8, xMax: 8, yMin: -2, yMax: 6 }
    },
    {

        id: 8,
        name: "V for vector",
        start: { x: -4, y: 4 },
        meta: { x: 4, y: 4 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 2 },
            { x: 0, y: 0 },
            { x: 2, y: 2 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.03,
        hint: "abs(x) - wartosc bezwzgledna",
        viewRange: { xMin: -6, xMax: 6, yMin: -2, yMax: 6 }
    },
    {

        id: 9,
        name: "Double-v",
        start: { x: -6, y: 2 },
        meta: { x: 4, y: 2 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: -1 },
            { x: -1, y: 1 },
            { x: 1, y: -1 }
        ],
        hazards: [
            // Subtelne przeszkody wymuszające zygzak, upewniające gracza do wcięcia się w strukturę
            { polygon: [{ x: -3.5, y: 1 }, { x: -3, y: 0.5 }, { x: -2.5, y: 1 }, { x: -3, y: 1.5 }] },
            { polygon: [{ x: 0.5, y: 1 }, { x: 1, y: 0.5 }, { x: 1.5, y: 1 }, { x: 1, y: 1.5 }] },
            { polygon: [{ x: -4, y: -1.5 }, { x: -2, y: -1.5 }, { x: -2, y: -4 }, { x: -4, y: -4 }] },
            { polygon: [{ x: 0, y: -1.5 }, { x: 2, y: -1.5 }, { x: 2, y: -4 }, { x: 0, y: -4 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.04,
        hint: "Zastosuj podwójną wartość bezwzględną!",
        viewRange: { xMin: -7, xMax: 5, yMin: -3, yMax: 3 }
    },
    {

        id: 10,
        name: "Mix",
        start: { x: -3, y: 5 },
        meta: { x: 3, y: 2 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 0 },
            { x: 0, y: 4 },
            { x: 1, y: 6 }
        ],
        allowDomainGaps: true,
        intervals: [
            { id: 0, min: -Infinity, max: 0, color: '#00ffff', label: 'x < 0' },
            { id: 1, min: 0, max: Infinity, color: '#ff00ff', label: 'x >= 0' }
        ],
        hazards: [
            // Blokada by uniemozliwic puszczenie prostej y=4 w miejscu styku na x=0
            { polygon: [{ x: -0.5, y: 0.1 }, { x: 0, y: 3 }, { x: 0.5, y: 0.1 }, { x: 0, y: -2 }] },
            // Górna blokada, odciagajaca od gładkich parabol na calej dlugości
            { polygon: [{ x: -1, y: 8 }, { x: -1, y: 5.5 }, { x: 1, y: 7 }, { x: 1, y: 8 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.03,
        hint: "Po lewej stronie zera użyj potęgi obudowanej wartością bezwzględną. Po prawej załami prosto opadający moduł!",
        viewRange: { xMin: -4, xMax: 4, yMin: -1, yMax: 7 }
    },

    // =============== POZIOMY Z PRZEDZIALAMI (PIECEWISE) ===============

    {
        id: 11,
        name: "Viruses and slide",
        start: { x: -6, y: 1 },
        meta: { x: 4, y: 0.25 },
        tolerance: 0.1,
        pickups: [
            { x: 0, y: 4 },
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '/', '(', ')', '^', 'pi'],
        baseSpeed: 0.03,
        intervals: [
            { id: 0, min: -Infinity, max: 0, color: '#00ffff', label: 'x < 0' },
            { id: 1, min: 0, max: Infinity, color: '#ff00ff', label: 'x >= 0' }
        ],
        hint: "Przedzialy + parametry - powodzenia!",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    },

    {
        id: 12,
        name: "Zeros",
        start: { x: -6, y: 0 },
        meta: { x: 6, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: 0 },
            { x: 0, y: 4 },
            { x: 3, y: 0 }
        ],
        hazards: [
            { xMin: -1.5, xMax: 1.5, yMin: -1, yMax: 2 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'pi'],
        baseSpeed: 0.03,
        hint: "Przeskocz przeszkode",
        viewRange: { xMin: -8, xMax: 8, yMin: -3, yMax: 6 }
    },
    {

        id: 13,
        name: "Zigzag",
        start: { x: -4, y: 3 },
        meta: { x: 4, y: -3 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 3 },
            { x: 1, y: -3 }
        ],
        hazards: [
            // Linia wodna blisko "kanału", pod punktem docelowym
            { polygon: [{ x: 1, y: -3.5 }, { x: 5, y: -3.5 }, { x: 5, y: -5 }, { x: 1, y: -5 }] },
            // Podwodna, skośna piaszczysta linia brzegu - ozdoba podkreślająca spadek między -2 a 1!
            { polygon: [{ x: -3, y: -0.5 }, { x: -2.3, y: -0.5 }, { x: 0.8, y: -5 }, { x: -3, y: -5 }] },
            // Górna chmara chmur nad poziomami startu
            { polygon: [{ x: -5, y: 5 }, { x: -1, y: 5 }, { x: -1, y: 4 }, { x: -5, y: 4.5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '(', ')', 'abs'],
        baseSpeed: 0.03,
        hint: "Skonstruuj funkcję z dwóch wartości bezwzględnych. Zastanów się, w jakich punktach występuje ostre 'złamanie' lądu!",
        viewRange: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 }
    },
    {
        id: 14,
        name: "Parameter",
        start: { x: -5, y: 0 },
        meta: { x: 5, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: 0 },
            { x: -3, y: 2 },
            { x: -3, y: -2 },
            { x: 3, y: 0 },
            { x: 3, y: 2 },
            { x: 3, y: -2 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'a', 'pi'],
        baseSpeed: 0.03,
        parameter: {
            name: 'a',
            values: [0, 1, -1],
            mainIndex: 0
        },
        hint: "Uzyj parametru 'a' - kazda wartosc to inny ludzik!",
        viewRange: { xMin: -7, xMax: 7, yMin: -4, yMax: 4 }
    },
    {
        id: 15,
        name: "Family of squares",
        start: { x: -5, y: 0 },
        meta: { x: 5, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: 0 },
            { x: -3, y: 2 },
            { x: -3, y: -2 },
            { x: 3, y: 0 },
            { x: 3, y: 2 },
            { x: 3, y: -2 }
        ],
        hazards: [
            { xMin: -0.5, xMax: 0.5, yMin: 1.5, yMax: 2.5 },
            { xMin: -0.5, xMax: 0.5, yMin: -1.5, yMax: -0.5 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'a', 'pi'],
        baseSpeed: 0.03,
        parameter: {
            name: 'a',
            values: [0, 2, -2],
            mainIndex: 0
        },
        hint: "Uzyj parametru 'a' - kazda wartosc to inny ludzik!",
        viewRange: { xMin: -7, xMax: 7, yMin: -4, yMax: 4 }
    },

    {

        id: 16,
        name: "Don't be late!",
        start: { x: -4, y: 0 },
        meta: { x: 4, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 0 },
            { x: 0, y: 2 },
            { x: 0, y: -2 },
            { x: 2, y: 0 }
        ],
        hazards: [
            { xMin: -2.5, xMax: -1.5, yMin: 1.5, yMax: 2.5 },
            { xMin: 1.5, xMax: 2.5, yMin: 1.5, yMax: 2.5 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'a', 'pi'],
        baseSpeed: 0.03,
        parameter: {
            name: 'a',
            values: [0, 1, -1],
            mainIndex: 0
        },
        hint: "a*x^2 - rozne parabole!",
        viewRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 }
    },

    // =============== POZIOMY ZAAWANSOWANE (bez nowych funkcji) ===============
    {
        id: 17,
        name: "Devil's Graph",
        start: { x: -6, y: 2 },
        meta: { x: 6, y: 2 },
        tolerance: 0.1,
        pickups: [{ x: 0, y: 2 }],
        hazards: [
            { polygon: [{ x: -8, y: 5 }, { x: 8, y: 5 }, { x: 8, y: 3 }, { x: -8, y: 3 }] },
            { polygon: [{ x: -8, y: 1 }, { x: 8, y: 1 }, { x: 8, y: -5 }, { x: -8, y: -5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['0', '6', '+', '-', '*', '^', 'sin', 'cos', '(', ')', 'pi'],
        baseSpeed: 0.03,
        hint: "Masz tylko 6 i zero! Złóż z nich liczbę 2 na potrzeby prostej y=2 (tip: użyj trygonometrii i kątów by wyjść z ułamków!).",
        viewRange: { xMin: -8, xMax: 8, yMin: -5, yMax: 5 }
    },
    {
        id: 18,
        name: "No Passage?",
        start: { x: -4, y: 0.5 },
        meta: { x: 4, y: -0.5 },
        tolerance: 0.15,
        pickups: [],
        hazards: [
            // Ukośny prostokąt wyznaczony prostymi y = x + 0.5 oraz y = x - 0.5
            // Wyciągnięty na długość by blokować środek mapy chroniąc asymptotę zera
            { polygon: [{ x: -8, y: -7.5 }, { x: 8, y: 8.5 }, { x: 8, y: 7.5 }, { x: -8, y: -8.5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "Spróbuj ułamka algebraicznego rzędu c/x by bezpiecznie wymanewrować wokół tego długiego pasa",
        viewRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 }
    },


    {
        id: 19,
        name: "Cage",
        start: { x: -6, y: 2.5 },
        meta: { x: 4, y: 1.5 },
        tolerance: 0.1,
        pickups: [],
        hazards: [
            // Klatka dla lewej górnej części wykresu (ogranicza ucieczkę i wymusza asymptoty)
            // Poziomy prostokąt owijający od spodu do y=2
            { polygon: [{ x: -8, y: 1.1 }, { x: -1, y: 1.1 }, { x: -1, y: 2 }, { x: -8, y: 2 }] },

            // Pionowy prostokąt, zablokowany od ściany z prawej na x=-1
            { polygon: [{ x: 0, y: 2 }, { x: -1, y: 2 }, { x: -1, y: 8 }, { x: 0, y: 8 }] }

        ],
        timedHazards: [],
        allowDomainGaps: true,
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'ln'],
        baseSpeed: 0.03,
        hint: "Rozszyfruj na podstawie klatki proste obu asymptot i zamień je na ułamek postaci (ax-b)/(cx+d)",
        viewRange: { xMin: -7, xMax: 6, yMin: -3, yMax: 5 }
    },



    // =============== POZIOMY KOMBINOWANE (przedzialy + parametr) ===============
    {
        id: 20,
        name: "Pickups",
        start: { x: -6, y: 0 },
        meta: { x: 6, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -4, y: 2 },
            { x: -4, y: -2 },
            { x: -1, y: 0 },
            { x: 2, y: 3 },
            { x: 2, y: -1 },
            { x: 5, y: 0 }
        ],
        hazards: [],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'a', 'pi'],
        baseSpeed: 0.03,
        intervals: [
            { id: 0, min: -Infinity, max: 0, color: '#00ffff', label: 'x < 0' },
            { id: 1, min: 0, max: Infinity, color: '#ff00ff', label: 'x >= 0' }
        ],
        parameter: {
            name: 'a',
            values: [0, 2, -2],
            mainIndex: 0
        },
        hint: "Przedzialy + parametry - powodzenia!",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    }
    ,
    {
        id: 21,
        name: "Logarithm wings",
        start: { x: -3, y: 0 },
        meta: { x: 3, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -0.15, y: -3 },
            { x: 0.15, y: -3 }
        ],
        hazards: [
            // Pionowy prostokąt -0.5 do 0.5 idący w górę od y = 0
            { polygon: [{ x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 8 }, { x: -0.5, y: 8 }] },

            // Lewy trójkąt, wierzchołek sięga (-1, -2)
            { polygon: [{ x: -6, y: -8 }, { x: -1, y: -2 }, { x: -1, y: -8 }] },

            // Prawy trójkąt, wierzchołek sięga (1, -2)
            { polygon: [{ x: 1, y: -8 }, { x: 1, y: -2 }, { x: 6, y: -8 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'ln', 'abs'],
        baseSpeed: 0.03,
        hint: "Skorzystaj z logarytmu naturalnego ln() w połączeniu z wartością bezwzględną!",
        viewRange: { xMin: -5, xMax: 5, yMin: -6, yMax: 3 }
    },


    {
        id: 22,
        name: "New base",
        start: { x: -3, y: 1 },
        meta: { x: 5, y: -1 },
        tolerance: 0.1,
        pickups: [
            { x: -1, y: 0 }
        ],
        hazards: [
            // Potrójnie cięta jaskinia na wylot. Wyklucza płynny pofalowany taniec sinusa i cosinusa poprzez
            // pionowe "zęby" wystające na trasie w poprzek lotu.
            { polygon: [{ x: 0.5, y: 5 }, { x: 1.5, y: 5 }, { x: 1.5, y: 0.6 }, { x: 0.5, y: 0.6 }] },
            { polygon: [{ x: 2.5, y: 5 }, { x: 3.5, y: 5 }, { x: 3.5, y: 0.6 }, { x: 2.5, y: 0.6 }] },

            // Dach jaskini od góry
            { polygon: [{ x: -6, y: 2 }, { x: 8, y: 2 }, { x: 8, y: 8 }, { x: -6, y: 8 }] },
            // Podłoga tuż za pierwszym odbiciem w dół krzywej w okolicy zera
            { polygon: [{ x: -1, y: -5 }, { x: 8, y: -5 }, { x: 8, y: -1.3 }, { x: -1, y: -1.3 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '/', '(', ')', 'ln'],
        baseSpeed: 0.03,
        hint: "Zamień logarytm dowolnej podstawy na ułamek, a następnie uprość do odejmowania! (loga(b) = ln(b)/ln(a))",
        viewRange: { xMin: -5, xMax: 6, yMin: -2, yMax: 3 }
    },

    {

        id: 23,
        name: "Hindsight bias",
        start: { x: -6, y: -3 },
        meta: { x: 6, y: 3 },
        tolerance: 0.1,
        pickups: [],
        intervals: [

        ],
        hazards: [
            // Korytarze wejściowe dociskające wokół asymptoty y = 0.5x
            { polygon: [{ x: -6, y: -1.0 }, { x: -2, y: 1.5 }, { x: -2, y: 8 }, { x: -6, y: 8 }] },
            { polygon: [{ x: -6, y: -4.0 }, { x: -2, y: -2.0 }, { x: -2, y: -8 }, { x: -6, y: -8 }] },

            // Środkowa blokada (wymusza na f(x) wystrzelenie w +inf i powrót z -inf w zerze)

            { polygon: [{ x: 0, y: 0.6 }, { x: 1, y: 1.8 }, { x: 1, y: 8 }, { x: 0, y: 8 }] },

            // Korytarze wyjściowe 
            { polygon: [{ x: 2, y: 2.0 }, { x: 6, y: 4.0 }, { x: 6, y: 8 }, { x: 2, y: 8 }] },
            { polygon: [{ x: 1, y: -1.0 }, { x: 6, y: 1.5 }, { x: 6, y: -8 }, { x: 1, y: -8 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "Pojedyncza prosta zderzy się z centrum mapy. Potrzebujesz tu krzywej, która wpada w asymptotę pionową na x=0 i ukośną z boku (y=0.5x)",
        viewRange: { xMin: -7, xMax: 7, yMin: -6, yMax: 6 }
    },
    {
        id: 24,
        name: "At bay",
        start: { x: -6.28, y: 1 },
        meta: { x: 6.28, y: 1 },
        tolerance: 0.02,
        pickups: [
            { x: 1.57, y: 3 }
        ],
        hazards: [
            // Mur 1: wymusza zanurzenie poniżej y=0 w okolicach x = -π/2
            // Sine: 2*sin(x)+1 spada tu do -1, wielomian nie zdąży się zanurzyć
            { xMin: -2, xMax: -1, yMin: 1, yMax: 5 },

            // Mur 2: wymusza zanurzenie poniżej y=0 w okolicach x = 3π/2
            // Drugie zanurzenie — żaden wielomian stopnia ≤ 4 nie przetrwa obu murów
            { xMin: 4.2, xMax: 5.2, yMin: 1, yMax: 5 },
            { xMin: 1.1, xMax: 2.1, yMin: -3, yMax: 1 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'pi'],
        baseSpeed: 0.03,
        hint: "Spróbuj funkcji trygonometrycznej! Musisz ją przesunąć i rozciągnąć by trafić start, metę i pickup.",
        viewRange: { xMin: -8, xMax: 8, yMin: -3, yMax: 5 }
    },
    {

        id: 25,
        name: "There is logic in it!",
        start: { x: -5, y: 0 },
        meta: { x: 5, y: 0 },
        tolerance: 0.1,
        pickups: [
            { x: -1, y: -4 },
            { x: 0, y: -4 },
            { x: 1, y: -4 }
        ],
        hazards: [
            { xMin: -6, xMax: 6, yMin: 1, yMax: 5 },
            { xMin: -6, xMax: -3, yMin: -7, yMax: -1 },
            { xMin: 3, xMax: 6, yMin: -7, yMax: -1 }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'pi'],
        baseSpeed: 0.03,
        hint: "x^2/4 - 4 (wjedz w doline)",
        viewRange: { xMin: -7, xMax: 7, yMin: -6, yMax: 3 }
    },

    {

        id: 26,
        name: "It's not a joke!",
        start: { x: -6, y: 1 },
        meta: { x: 6, y: 1 },
        tolerance: 0.1,
        hasBlockade: false,
        pickups: [
            { x: -3, y: 1 },
            { x: 0, y: 1 },
            { x: 3, y: 1 }
        ],
        hazards: [],
        timedHazards: [
            { x: 0, y: 3, interval: 3000, duration: 1500, type: 'falling_rock', direction: 'left' },
            { x: 0, y: -2, interval: 2000, duration: 1500, type: 'falling_rock', direction: 'right' }
        ],
        // Brak klawisza '1', '0', '/' i '-' zabezpiecza przed wpisaniem prostej bez użycia sin/cos.
        // Udostępniamy ^2, mnożenie i cyfry 2-9 oraz abs by dać pole do radosnej trygonometrii.
        allowedKeys: ['x', '2', '3', '4', '5', '6', '7', '8', '9', '+', '*', '(', ')', '^', 'sin', 'cos', 'abs'],
        baseSpeed: 0.03,
        hint: "Brak 1, 0, minusa i dzielenia. Przypomnij sobie najważniejszy wzór trygonometryczny: sin(x)^2 + cos(x)^2 = ?",
        viewRange: { xMin: -8, xMax: 8, yMin: -5, yMax: 5 }
    },
    {
        id: 27,
        name: "Absolutely not!",
        start: { x: -6, y: -2 },
        meta: { x: 6, y: -2 },
        tolerance: 0.1,
        pickups: [
            { x: -3, y: 2 },
            { x: 0, y: -2 },
            { x: 3, y: 2 }
        ],
        hazards: [
            { xMin: -3.5, xMax: -2.5, yMin: -5, yMax: 0 },
            { xMin: 2.5, xMax: 3.5, yMin: -5, yMax: 0 }
        ],

        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'pi'],
        baseSpeed: 0.03,
        hint: "sin(x) lub cos(x)",
        viewRange: { xMin: -8, xMax: 8, yMin: -4, yMax: 5 }
    },
    {

        id: 28,
        name: "Invisible bridge",
        start: { x: -6, y: 2 },
        meta: { x: 6, y: 2 },
        tolerance: 0.1,
        pickups: [],
        allowDomainGaps: true,
        intervals: [],
        hazards: [
            // Czerwona ściana zniechęcająca do prostych. Potężna i nieprzebyta przeszkoda o szerokości -1 do 1.
            { polygon: [{ x: -1, y: 8 }, { x: 1, y: 8 }, { x: 1, y: -8 }, { x: -1, y: -8 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.03,
        hint: "Przepaść jest na tyle szeroka, że trzeba wykonać skok w hiperprzestrzeń. Użyj pierwiastka z liczbą ujemną pod nim dla 'usunięcia' fragmentu trasy.",
        viewRange: { xMin: -8, xMax: 8, yMin: -2, yMax: 6 }
    },


    {
        id: 29,
        name: "Try not to touch it!",
        start: { x: -6, y: 0 },
        meta: { x: 4, y: 1 },
        tolerance: 0.1,
        pickups: [
            { x: 0, y: -1 }
        ],
        hazards: [
            // Ściana na asymptocie x = -2. Tangens ucieka nad/pod nią (y≈8.5 przy x=-2.3
            // i y≈-8 przy x=-1.7), ale każda ciągła funkcja w nią uderzy.
            // Sufit przy pickupie — wymusza zejście poniżej y≈0.
            { xMin: -2.3, xMax: -1.8, yMin: -2, yMax: 6 },
            // Tangens daje tu y=-1, głowa ludzika przy ~-0.3 → zapas 0.8 kratki do sufitu.
            { xMin: -0.5, xMax: 0.5, yMin: 0.5, yMax: 5 },
            { xMin: -8, xMax: -2, yMin: -2, yMax: -1.5 },
            { xMin: 1.5, xMax: 2.5, yMin: -6, yMax: -1 }
        ],
        timedHazards: [],
        allowDomainGaps: true,
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'pi'],
        baseSpeed: 0.03,
        hint: "Funkcja z asymptotami... jak złożysz sin i cos by uzyskać tangensa? Pamiętaj o przesunięciu i skalowaniu argumentu!",
        viewRange: { xMin: -8, xMax: 6, yMin: -4, yMax: 4 }
    },
    {

        id: 30,
        name: "Relationship",
        start: { x: -3, y: 1 },
        meta: { x: 5, y: 0.5 },
        tolerance: 0.1,
        pickups: [
            { x: -2, y: 0 },
            { x: -2, y: 1 },
            { x: -1, y: 1 },
            { x: -1, y: -1 },
            { x: 1, y: 1 },
            { x: 4, y: 1.5 }
        ],
        parameter: {
            name: 'a',
            values: [-1, 0],
            mainIndex: 0
        },
        intervals: [
            { id: 0, min: -Infinity, max: -1, color: '#00ffff', label: 'x < -1' },
            { id: 1, min: -1, max: 3, color: '#ffff00', label: '-1 <= x < 3' },
            { id: 2, min: 3, max: Infinity, color: '#ff00ff', label: 'x >= 3' }
        ],
        hazards: [
            // Czerwony trójkąt, wierzchołek podnesiony do 1.9 by puścił patyczaka o wzroscie 0.888 na y=1
            { polygon: [{ x: -3, y: 8 }, { x: 0, y: 1.4 }, { x: 3, y: 8 }] },

            // Trójkąt idealnie wzdłuż czerwonej linii - obniżony o 0.1 by głowa i nogi na linii y=x nie rwały hitboxa
            { polygon: [{ x: -1, y: -1.1 }, { x: 3, y: 0.4 }, { x: 3, y: -1.1 }] },

            // Zęby wymuszające funkcję wykładniczą -2^|x-4| + 2.5 zamiast paraboli czy czystego modułu
            // Dolne zęby ostrzegawcze blokujące y=1.0 (zwykły moduł uderzy stopami)
            { polygon: [{ x: 3.4, y: 0 }, { x: 3.5, y: 1.05 }, { x: 3.6, y: 0 }] },
            { polygon: [{ x: 4.4, y: 0 }, { x: 4.5, y: 1.05 }, { x: 4.6, y: 0 }] },

            // Górne zęby (sufit) blokujące y=1.25 (parabola wbije tam głowę 1.25+0.88=2.13), exponencie na wys 1.97 puści pod!
            { polygon: [{ x: 3.4, y: 5 }, { x: 3.5, y: 2.4 }, { x: 3.6, y: 5 }] },
            { polygon: [{ x: 4.4, y: 5 }, { x: 4.5, y: 2.4 }, { x: 4.6, y: 5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', 'a', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.03,
        hint: "Parametr a=0 zbiera górne punkty. W trzecim przedziale użyj modułu w potędze żeby zmieścić głowę pod kleszczami!",
        viewRange: { xMin: -4, xMax: 6, yMin: -2, yMax: 5 }
    },



    {

        id: 31,
        name: "Wavy Hills",
        start: { x: -6, y: -2 },
        meta: { x: 6, y: 2 },
        tolerance: 0.1,
        pickups: [{ x: -2, y: 2 }, { x: 2, y: -2 }],
        hazards: [
            // Oble figury - zblizajace sie z góry i dolu pająki 
            { polygon: [{ x: -4, y: 8 }, { x: 0, y: 8 }, { x: -2, y: 3 }] },
            { polygon: [{ x: 0, y: -8 }, { x: 4, y: -8 }, { x: 2, y: -3 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'ln'],
        baseSpeed: 0.03,
        hint: "Wejdź finezyjnie na szczyty między przeszkodami poligonów wielomianem wyższego rzędu obliczając ekstremum lub pofaluj z sinusem na wietrze.",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    },
    {

        id: 32,
        name: "High score",
        start: { x: -4, y: 0 },
        meta: { x: 4, y: 4 },
        tolerance: 0.1,
        pickups: [
            { x: 0, y: 2 }
        ],
        hazards: [
            { xMin: -4, xMax: 4, yMin: 5, yMax: 6 },
        ],
        timedHazards: [
            { x: 0, interval: 2500, duration: 500, type: 'falling_rock' }
        ],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'abs', 'pi'],
        baseSpeed: 0.03,
        hint: "x/2 + 2.5 (linia do portalu)",
        viewRange: { xMin: -7, xMax: 7, yMin: -2, yMax: 7 }
    },
    {

        id: 33,
        name: "Get out fast!",
        start: { x: -4.5, y: 3 },
        meta: { x: 4.5, y: 3 },
        tolerance: 0.1,
        pickups: [{ x: 0, y: 0 }],
        hazards: [
            // Oble figury - zblizajace sie z góry i dolu pająki 
            { xMin: -0.5, xMax: 0.5, yMin: 2, yMax: 5 },

        ],
        timedHazards: [{ x: 0, y: 0, interval: 1400, duration: 500, type: 'falling_rock', direction: 'left' }],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'abs'],
        baseSpeed: 0.03,
        hint: "Rozwiąż ten układ tak, by przecisnąć się obok spadających głazów używając matematycznej finezji.",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    },

    {

        id: 34,
        name: "Rollercoaster",
        start: { x: -2, y: 0 },
        meta: { x: 4, y: 0 },
        tolerance: 0.1,
        pickups: [{ x: 0, y: 2 }],
        hazards: [
            // Trójkąt podążający za spadkami po obu stronach (nie daje zjechać pod ekstremum 0,2)
            { polygon: [{ x: -4, y: -5 }, { x: 0, y: 1.8 }, { x: 4, y: -5 }] },
            // Sufit nad punktem ekstremum - ustala limit wysokości (0,2 to maks)
            { polygon: [{ x: -0.8, y: 6 }, { x: 0.8, y: 6 }, { x: 0.8, y: 3 }, { x: -0.8, y: 3 }] },
            // Dodatkowy trójkąt pod metą, by zawęzić wjazd do 4, 0 z góry
            { polygon: [{ x: 2, y: -5 }, { x: 4, y: -0.5 }, { x: 6, y: -5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^'],
        baseSpeed: 0.03,
        hint: "Trasa wymaga wielomianu 3. stopnia z idealnie namierzonym ekstremum w (0, 2), przyda się pochodna",
        viewRange: { xMin: -4, xMax: 6, yMin: -3, yMax: 5 }
    },

    {

        id: 35,
        name: "Shield",
        start: { x: -6, y: -2 },
        meta: { x: 6, y: -2 },
        tolerance: 0.1,
        hasBlockade: true,
        pickups: [
            { x: -3, y: -2 },
            { x: 0, y: -2 },
            { x: 3, y: -2 }
        ],
        hazards: [],
        timedHazards: [
            { x: -4, interval: 2500, duration: 600, type: 'falling_rock' },
            { x: -2, interval: 2500, duration: 600, type: 'falling_rock' },
            { x: 0, interval: 2500, duration: 600, type: 'falling_rock' },
            { x: 2, interval: 2500, duration: 600, type: 'falling_rock' },
            { x: 4, interval: 2500, duration: 600, type: 'falling_rock' }
        ],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'pi'],
        baseSpeed: 0.03,
        hint: "Zbuduj dach! Wpisz 'y = 4' w pomaranczowym polu by uchronic sie przed glazami.",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    },


    {

        id: 36,
        name: "Quantum Gates",
        start: { x: -4, y: -2 },
        meta: { x: 4, y: -2 },
        tolerance: 0.1,
        pickups: [
            { x: 2, y: 1 },
            { x: 2, y: -1 }
        ],
        allowDomainGaps: true,
        intervals: [],
        hazards: [
            // Środkowy diament blokujący y=0 na x=2 w celu obcięcia gładkich krzywych
            { polygon: [{ x: 1.6, y: 0 }, { x: 2, y: 0.6 }, { x: 2.4, y: 0 }, { x: 2, y: -0.6 }] },

            // Górny diament (ściana) zawieszony nad górnym pickupem
            { polygon: [{ x: 1.6, y: 5 }, { x: 2, y: 1.8 }, { x: 2.4, y: 5 }] },

            // Dolny diament wyrastający spod dolnego pickupa
            { polygon: [{ x: 1.6, y: -5 }, { x: 2, y: -1.8 }, { x: 2.4, y: -5 }] },

            // Skośne ściany korytarza dla estetyki pioruna/kwantowej ramy
            { polygon: [{ x: -4, y: 0.5 }, { x: 1, y: 3 }, { x: 1, y: 5 }, { x: -4, y: 5 }] },
            { polygon: [{ x: -4, y: -4 }, { x: 1.6, y: -1.2 }, { x: 1.6, y: -5 }, { x: -4, y: -5 }] },
            { polygon: [{ x: 2.4, y: 1.2 }, { x: 4, y: 4 }, { x: 4, y: 5 }, { x: 2.4, y: 5 }] },
            { polygon: [{ x: 3, y: -3 }, { x: 4, y: -4.5 }, { x: 4, y: -5 }, { x: 3, y: -5 }] }
        ],
        timedHazards: [],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'abs'],
        baseSpeed: 0.03,
        hint: "Zbuduj funkcję warunkową w jednym równaniu używając modułów i ułamków, aby dziedzina znikła dokładnie w ułamku z x=2!",
        viewRange: { xMin: -5, xMax: 5, yMin: -4, yMax: 3 }
    },

    {

        id: 37,
        name: "Mirror Room",
        start: { x: -6, y: -2 },
        meta: { x: 7, y: 2 },
        tolerance: 0.1,
        hasBlockade: true,
        pickups: [
            { x: -3, y: 0 },
            { x: 2, y: 1 },
            { x: 5, y: -2 }
        ],
        hazards: [],
        timedHazards: [
            { x: -4, y: 0, interval: 3000, duration: 800, type: 'falling_rock', direction: 'left' },
            { x: 2, y: 1, interval: 3000, duration: 800, type: 'falling_rock', direction: 'right' },
            { x: 5, y: -2, interval: 3000, duration: 800, type: 'falling_rock', direction: 'left' },
            { x: 0, interval: 2500, duration: 600, type: 'falling_rock', direction: 'bottom' },
        ],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'abs', 'pi'],
        baseSpeed: 0.03,
        intervals: [
            { id: 0, min: -Infinity, max: 0, color: '#00ffff', label: 'x < 0' },
            { id: 1, min: 0, max: Infinity, color: '#ff00ff', label: 'x >= 0' }
        ],
        hint: "Skacz góra-dół uciekając przed promieniami ze scian bocznych (X) i wbuduj y=-1 przeciw glilom ratującym od dołu!",
        viewRange: { xMin: -8, xMax: 8, yMin: -6, yMax: 6 }
    },
    {
        id: 38,
        name: "Absolute Valley",
        start: { x: -5, y: 2 },
        meta: { x: 5, y: 2 },
        tolerance: 0.1,
        hasBlockade: true,
        blockadeType: 'circle',
        pickups: [
            { x: 0, y: -3 }
        ],
        hazards: [
            // Przeszkody wymuszające kształt V = wartość bezwzględna
            { xMin: -0.8, xMax: 0.8, yMin: -0.8, yMax: 5 },
            { xMin: -7, xMax: -2, yMin: -6, yMax: -2 },
            { xMin: 2, xMax: 7, yMin: -6, yMax: -2 }
        ],
        timedHazards: [
            { x: -1.5, interval: 3000, duration: 700, type: 'falling_rock', direction: 'top' },
            { x: 1.5, interval: 3000, duration: 700, type: 'falling_rock', direction: 'top' },
            { x: -6, y: -1.5, interval: 3000, duration: 800, type: 'falling_rock', direction: 'left' },
            { x: 6, y: -1.5, interval: 2000, duration: 800, type: 'falling_rock', direction: 'right' }
        ],
        allowedKeys: ['x', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '+', '-', '*', '/', '(', ')', '^', 'sin', 'cos', 'pi', 'ln'],
        baseSpeed: 0.03,
        hint: "Bez klawisza abs... ale √(x²) = |x|! Okrągła tarcza y² = r² - (x-c)² otuli całą dolinę chroniąc ze wszystkich stron.",
        viewRange: { xMin: -7, xMax: 7, yMin: -5.5, yMax: 5.5 }
    }

];

// Kolory dla parametrow (rozne wartosci)
const PARAMETER_COLORS = [
    '#00ffff', // Glowny - cyan
    '#ff6600', // Pomaranczowy
    '#ff00ff', // Magenta
    '#00ff00', // Zielony
    '#ffff00'  // Zolty
];

// Kolory dla przedzialow (jesli nie zdefiniowane w poziomie)
const INTERVAL_COLORS = [
    '#00ffff',
    '#ff00ff',
    '#ffff00',
    '#00ff00',
    '#ff6600'
];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS, PARAMETER_COLORS, INTERVAL_COLORS };
}

