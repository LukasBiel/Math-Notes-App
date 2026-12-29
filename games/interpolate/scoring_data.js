// =============================================================================
// SCORING_DATA — Progi na 3 gwiazdki
// =============================================================================
// bestTime      : Czas (sekundy) na 3★ — T <= bestTime => 3★
//                 2★ = T <= bestTime * 1.6  |  1★ = ukończenie
// bestFormulaLen: Suma długości wzorów (główne + blokada, bez spacji) na 3★
//                 2★ = L <= bestFormulaLen * 1.8  |  1★ = ukończenie
//
// Przykład: poziom z 2 przedziałami "x^2" + "2*x-1" + blokadą "4"
//           bestFormulaLen = 3 + 5 + 1 = 9
// =============================================================================

const SCORING_DATA = [
//  #   Nazwa levelu                  bestTime  bestFormulaLen
/* 01 */ { bestTime: 5.2, bestFormulaLen: 1 }, // "0"
/* 02 */ { bestTime: 4.6, bestFormulaLen: 5 }, // "x/2"
/* 03 */ { bestTime: 3.6, bestFormulaLen: 5 }, // "x^2"
/* 04 */ { bestTime: 6.0, bestFormulaLen: 6 }, // "1" + "x/2+1"
/* 05 */ { bestTime: 4.2, bestFormulaLen: 10 }, // zjazd — hint: "-x+?"
/* 06 */ { bestTime: 5.2, bestFormulaLen: 8 }, // "0" — timing przez głaz
/* 07 */ { bestTime: 6.4, bestFormulaLen: 5 }, // "0" + "2" + "4" — schody
/* 08 */ { bestTime: 4.2, bestFormulaLen: 6 }, // "abs(x)"
/* 09 */ { bestTime: 3.9, bestFormulaLen: 17 }, // podwójny abs
/* 10 */ { bestTime: 3.9, bestFormulaLen: 22 }, // 2 przedziały + moduł
/* 11 */ { bestTime: 5.0, bestFormulaLen: 16 }, // 2 przedziały
/* 12 */ { bestTime: 6.8, bestFormulaLen: 23 }, // trig + skok
/* 13 */ { bestTime: 2.8, bestFormulaLen: 17 }, // 2× abs zatoka
/* 14 */ { bestTime: 4.1, bestFormulaLen: 2 }, // parametr a — prosta
/* 15 */ { bestTime: 4.1, bestFormulaLen: 13 }, // parametr a — kwadrat
/* 16 */ { bestTime: 3.3, bestFormulaLen: 12 }, // "a*x^2"
/* 17 */ { bestTime: 5.0, bestFormulaLen: 8 }, // trig z cyfr 6 i 0
/* 18 */ { bestTime: 7.0, bestFormulaLen: 4 }, // "1/x"
/* 19 */ { bestTime: 8.3, bestFormulaLen: 11 }, // homograficzna
/* 20 */ { bestTime: 5.0, bestFormulaLen: 10 }, // 2 przedziały + parametr a
/* 21 */ { bestTime: 3.2, bestFormulaLen: 12 }, // "ln(abs(x))"
/* 22 */ { bestTime: 2.9, bestFormulaLen: 17 }, // logarytm złożony
/* 23 */ { bestTime: 8.0, bestFormulaLen: 14 }, // "x/2+1/x" ukosne
/* 24 */ { bestTime: 6.9, bestFormulaLen: 9 }, // "2*sin(x)+1"
/* 25 */ { bestTime: 6.3, bestFormulaLen: 14 }, // "x^2/4-4"
/* 26 */ { bestTime: 5.0, bestFormulaLen: 17 }, // tożsamość trygon.
/* 27 */ { bestTime: 6.7, bestFormulaLen: 13 }, // "2*sin(x)"
/* 28 */ { bestTime: 5.2, bestFormulaLen: 14 }, // "sqrt(x^2-1)" teleport
/* 29 */ { bestTime: 8.9, bestFormulaLen: 31 }, // tangens = sin/cos
/* 30 */ { bestTime: 3.6, bestFormulaLen: 50 }, // 3 przedziały + parametr
/* 31 */ { bestTime: 7.0, bestFormulaLen: 11 }, // falujące wzgórza
/* 32 */ { bestTime: 5.1, bestFormulaLen: 14 }, // "x/2+2.5"
/* 33 */ { bestTime: 4.1, bestFormulaLen: 17 }, // główny wzór + blokada
/* 34 */ { bestTime: 5.5, bestFormulaLen: 7 }, // "x/2+2.5"
/* 35 */ { bestTime: 2.8, bestFormulaLen: 15 }, // wielomian 3. stopnia
/* 36 */ { bestTime: 5.0, bestFormulaLen: 3 }, // "-2" + blokada "4"
/* 37 */ { bestTime: 4.0, bestFormulaLen: 20 }, // "abs(x-2)/(x-2)" kwantowe
/* 38 */ { bestTime: 7.5, bestFormulaLen: 40 }, // 2 przedziały + blokada
/* 39 */ { bestTime: 5.0, bestFormulaLen: 17 }, // dolina + okrągła blokada
];

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SCORING_DATA };
}
