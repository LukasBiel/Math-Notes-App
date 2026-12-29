// Silnik gry Interpolate - z obsluga przedzialow i parametrow

const GameState = {
    EDITING: 'editing',
    SIMULATING: 'simulating',
    FALLING: 'falling',
    CRASHING: 'crashing',
    WON: 'won',
    LOST: 'lost',
    PAUSED: 'paused'
};

// Pomocnicze algorytmy geometryczne
function lineSegmentsIntersect(p0_x, p0_y, p1_x, p1_y, p2_x, p2_y, p3_x, p3_y) {
    const s1_x = p1_x - p0_x;
    const s1_y = p1_y - p0_y;
    const s2_x = p3_x - p2_x;
    const s2_y = p3_y - p2_y;
    const det = -s2_x * s1_y + s1_x * s2_y;
    if (Math.abs(det) < 0.000001) return false;

    const s = (-s1_y * (p0_x - p2_x) + s1_x * (p0_y - p2_y)) / det;
    const t = (s2_x * (p0_y - p2_y) - s2_y * (p0_x - p2_x)) / det;

    return s >= 0 && s <= 1 && t >= 0 && t <= 1;
}

function isPointInPolygon(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x, yi = poly[i].y;
        const xj = poly[j].x, yj = poly[j].y;
        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

const GameEngine = {
    currentLevel: 0,
    state: GameState.EDITING,
    completedLevels: new Set(),
    levelScores: {},       // levelIndex -> totalPoints (najlepszy wynik per level)

    // Formuly - tablica (dla przedzialow) lub pojedyncza wartosc
    formulas: [],           // Tablica formul dla przedzialow
    currentFormula: '',     // Pojedyncza formula (dla poziomow bez przedzialow)
    blockadeFormula: '',    // Formula dla bazy geometrycznej zabezpieczajacej przed glazami

    // Parametry
    parameterValues: [],    // Wartosci parametru uzyte przez usera
    activeParameterIndex: 0, // Ktora wartosc jest "glowna"

    // Ludziki - tablica dla wielu parametrow
    stickmen: [],           // [{x, y, angle, velocityY, isMain, paramValue, color, active}]

    // Stan symulacji
    currentTime: 0,
    simulationStartTime: 0,
    simulationTicks: 0,
    pauseStartTime: 0,
    activeTimedHazards: [],
    pickupsCollected: [],
    pickupDistances: [],  // dist |f(pickup.x) - pickup.y| w momencie zebrania
    startDist: null,      // dist |f(start.x) - start.y| przy starcie
    metaDist: null,       // dist |f(meta.x) - meta.y| przy wejsciu w mete
    lastScore: null,      // wynik ostatniego ukonczonego levelu
    loseReason: '',

    // Pobierz aktualny poziom
    getCurrentLevel() {
        return LEVELS[this.currentLevel];
    },

    // Czy poziom ma przedzialy?
    hasIntervals() {
        const level = this.getCurrentLevel();
        return level && level.intervals && level.intervals.length > 0;
    },

    // Czy poziom ma parametr?
    hasParameter() {
        const level = this.getCurrentLevel();
        return level && level.parameter;
    },

    // Pobierz przedzial dla danego x
    getIntervalForX(x) {
        const level = this.getCurrentLevel();
        if (!this.hasIntervals()) return null;

        for (const interval of level.intervals) {
            if (x >= interval.min && x < interval.max) {
                return interval;
            }
        }
        return null;
    },

    // Pobierz granice przedzialow (punkty gdzie sie lacza)
    getIntervalBoundaries() {
        const level = this.getCurrentLevel();
        if (!this.hasIntervals()) return [];

        const boundaries = new Set();
        for (const interval of level.intervals) {
            if (isFinite(interval.min)) boundaries.add(interval.min);
            if (isFinite(interval.max)) boundaries.add(interval.max);
        }
        return Array.from(boundaries).sort((a, b) => a - b);
    },

    // Ustaw poziom
    setLevel(levelIndex) {
        if (levelIndex >= 0 && levelIndex < LEVELS.length) {
            this.currentLevel = levelIndex;
            this.resetSimulation();
            return true;
        }
        return false;
    },

    // Zresetuj symulacje
    resetSimulation() {
        const level = this.getCurrentLevel();
        this.state = GameState.EDITING;
        this.currentTime = level.start.x;

        // Resetuj formuly
        if (this.hasIntervals()) {
            this.formulas = level.intervals.map(() => '');
        } else {
            this.formulas = [''];
        }
        this.currentFormula = '';
        this.blockadeFormula = '';

        // Resetuj parametry
        if (this.hasParameter()) {
            this.parameterValues = [...level.parameter.values];
            this.activeParameterIndex = level.parameter.mainIndex;
        } else {
            this.parameterValues = [0];
            this.activeParameterIndex = 0;
        }

        // Resetuj ludzikow
        this.stickmen = [];

        this.pickupsCollected = level.pickups.map(() => false);
        this.pickupDistances = level.pickups.map(() => null);
        this.startDist = null;
        this.metaDist = null;
        this.lastScore = null;
        this.loseReason = '';
        this.activeTimedHazards = [];
    },

    // Zresetuj symulacje ale zachowaj formuly (dla retry)
    resetSimulationKeepFormulas() {
        const level = this.getCurrentLevel();
        this.state = GameState.EDITING;
        this.currentTime = level.start.x;
        this.pauseStartTime = 0;

        // NIE resetuj formul - zachowaj je

        // Resetuj ludzikow
        this.stickmen = [];

        this.pickupsCollected = (level.pickups || []).map(() => false);
        this.pickupDistances = (level.pickups || []).map(() => null);
        this.startDist = null;
        this.metaDist = null;
        this.lastScore = null;
        this.loseReason = '';
        this.activeTimedHazards = [];
    },

    // Zatrzymanie klatek w tle bez resetu (PAUSED)
    pauseSimulation() {
        if (this.state === GameState.SIMULATING) {
            this.state = GameState.PAUSED;
            this.pauseStartTime = Date.now();
        }
    },

    // Wznowienie zamrozonej symulacji czasowej
    resumeSimulation() {
        if (this.state === GameState.PAUSED) {
            this.state = GameState.SIMULATING;
            // Rekompensata dla offsetu tak by wewnetrzne systemy timingu nie widzialy "przerwy"
            this.simulationStartTime += (Date.now() - this.pauseStartTime);
            this.pauseStartTime = 0;
        }
    },

    // Ustaw formule dla przedzialu
    setFormula(index, formula) {
        if (index < this.formulas.length) {
            this.formulas[index] = formula;
        }
    },

    // Ustaw pojedyncza formule (dla poziomow bez przedzialow)
    setSingleFormula(formula) {
        this.currentFormula = formula;
        this.formulas[0] = formula;
    },

    // Ustaw formule blokady
    setBlockadeFormula(formula) {
        this.blockadeFormula = formula;
    },

    // Zwraca tablicę wartości Y blokady dla danego x.
    // Dla blockadeType 'circle': y² = F(x) → [+√F(x), -√F(x)]
    // Dla zwykłej: y = F(x) → [y]
    getBlockadeYValues(x) {
        const level = this.getCurrentLevel();
        if (!this.blockadeFormula) return [];

        if (level.blockadeType === 'circle') {
            const val = this.evaluateAt(this.blockadeFormula, x);
            if (val === null || val < 0) return []; // y² < 0 → brak punktu na okręgu
            const sqrtVal = Math.sqrt(val);
            return [sqrtVal, -sqrtVal]; // górne i dolne półkole
        } else {
            const val = this.evaluateAt(this.blockadeFormula, x);
            if (val === null) return [];
            return [val];
        }
    },

    // Start symulacji
    startSimulation() {
        const level = this.getCurrentLevel();

        // Sprawdz czy wszystkie formuly sa wypelnione
        if (this.hasIntervals()) {
            for (let i = 0; i < this.formulas.length; i++) {
                if (!this.formulas[i] || this.formulas[i].trim() === '') {
                    this.state = GameState.FALLING;
                    this.loseReason = `FALL! No function defined for interval ${level.intervals[i].label}`;
                    this.initStickmenForFall();
                    return true;
                }
            }
        } else {
            if (!this.currentFormula || this.currentFormula.trim() === '') {
                return false;
            }
        }

        // Inicjalizuj ludzikow
        this.initStickmen();

        // Pre-flight check dla glownego ludzika
        const mainStickman = this.stickmen.find(s => s.isMain);
        if (!mainStickman) {
            return false;
        }

        const startY = this.evaluateForStickman(mainStickman, level.start.x);

        if (startY === null) {
            this.state = GameState.FALLING;
            this.loseReason = 'FALL! Function undefined at the start position';
            return true;
        }

        if (Math.abs(startY - level.start.y) > level.tolerance) {
            this.state = GameState.FALLING;
            this.loseReason = 'FALL! Function does not pass through the start point';
            return true;
        }

        this.startDist = Math.abs(startY - level.start.y);

        // Ustaw pozycje poczatkowe
        for (const stickman of this.stickmen) {
            stickman.x = level.start.x;
            const y = this.evaluateForStickman(stickman, level.start.x);
            stickman.y = y !== null ? y : level.start.y;
        }

        this.currentTime = level.start.x;
        this.simulationStartTime = Date.now();
        this.simulationTicks = 0;
        this.state = GameState.SIMULATING;
        return true;
    },

    // Inicjalizuj ludzikow
    initStickmen() {
        const level = this.getCurrentLevel();
        this.stickmen = [];

        if (this.hasParameter()) {
            // Jeden ludzik dla kazdej wartosci parametru
            for (let i = 0; i < this.parameterValues.length; i++) {
                this.stickmen.push({
                    x: level.start.x,
                    y: level.start.y,
                    angle: 0,
                    velocityY: 0,
                    isMain: (i === this.activeParameterIndex),
                    paramValue: this.parameterValues[i],
                    paramIndex: i,
                    color: PARAMETER_COLORS[i % PARAMETER_COLORS.length],
                    active: true,
                    finished: false
                });
            }
        } else {
            // Pojedynczy ludzik
            this.stickmen.push({
                x: level.start.x,
                y: level.start.y,
                angle: 0,
                velocityY: 0,
                isMain: true,
                paramValue: 0,
                paramIndex: 0,
                color: '#00ffff',
                active: true,
                finished: false
            });
        }
    },

    // Inicjalizuj ludzikow dla animacji spadania
    initStickmenForFall() {
        const level = this.getCurrentLevel();
        this.stickmen = [{
            x: level.start.x,
            y: level.start.y,
            angle: 0,
            velocityY: 0,
            isMain: true,
            paramValue: 0,
            paramIndex: 0,
            color: '#00ffff',
            active: true,
            finished: false
        }];
    },

    // Sprawdz ciaglosc na granicach przedzialow
    checkContinuity(paramValue) {
        const boundaries = this.getIntervalBoundaries();
        const level = this.getCurrentLevel();

        for (const boundary of boundaries) {
            // Pomijamy granice poza zakresem gry
            if (boundary <= level.start.x || boundary >= level.meta.x) continue;

            // Znajdz przedzialy przed i po granicy
            let leftInterval = null;
            let rightInterval = null;

            for (const interval of level.intervals) {
                if (interval.max === boundary) leftInterval = interval;
                if (interval.min === boundary) rightInterval = interval;
            }

            if (leftInterval && rightInterval) {
                const leftFormula = this.formulas[leftInterval.id];
                const rightFormula = this.formulas[rightInterval.id];

                const leftY = this.evaluateAt(leftFormula, boundary, paramValue);
                const rightY = this.evaluateAt(rightFormula, boundary, paramValue);

                if (leftY === null || rightY === null) {
                    return { ok: false, x: boundary };
                }

                if (Math.abs(leftY - rightY) > level.tolerance) {
                    return { ok: false, x: boundary };
                }
            }
        }

        return { ok: true };
    },

    // Oblicz wartosc funkcji dla danego ludzika
    evaluateForStickman(stickman, x) {
        if (this.hasIntervals()) {
            const interval = this.getIntervalForX(x);
            if (!interval) return null;
            return this.evaluateAt(this.formulas[interval.id], x, stickman.paramValue);
        } else {
            return this.evaluateAt(this.currentFormula, x, stickman.paramValue);
        }
    },

    // Aktualizuj symulacje
    updateSimulation() {
        if (this.state === GameState.FALLING) {
            this.updateFalling();
            return;
        }

        if (this.state === GameState.CRASHING) {
            if (Date.now() - this.crashTime > 1200) {
                this.state = GameState.LOST;
            }
            return;
        }

        if (this.state !== GameState.SIMULATING) return;
        this.simulationTicks++;

        const level = this.getCurrentLevel();
        const mainStickman = this.stickmen.find(s => s.isMain);

        // Aktualizuj timed hazards
        this.updateTimedHazards();

        // Aktualizuj kazdego aktywnego ludzika
        for (const stickman of this.stickmen) {
            if (!stickman.active || stickman.finished) continue;

            this.updateStickman(stickman);
        }

        // Sprawdz kolizje z pickupami dla wszystkich aktywnych ludzikow
        this.checkPickupCollisions();

        // Sprawdz czy glowny ludzik dotarl do mety
        if (mainStickman && mainStickman.x >= level.meta.x) {
            const metaY = this.evaluateForStickman(mainStickman, level.meta.x);

            if (metaY === null || Math.abs(metaY - level.meta.y) > level.tolerance) {
                this.state = GameState.FALLING;
                this.loseReason = 'MISS! You missed the goal portal';
                return;
            }

            this.metaDist = Math.abs(metaY - level.meta.y);
            mainStickman.finished = true;

            // Sprawdz czy wszystkie pickupy zebrane
            const allCollected = this.pickupsCollected.every(c => c);
            if (allCollected) {
                this.lastScore = this.calculateScore();
                this.state = GameState.WON;
                this.completedLevels.add(this.currentLevel);
                // Zachowaj najlepszy wynik per level
                const prev = this.levelScores[this.currentLevel] || 0;
                if (this.lastScore && this.lastScore.totalPoints > prev) {
                    this.levelScores[this.currentLevel] = this.lastScore.totalPoints;
                }
                this.saveProgress();
            } else {
                this.state = GameState.LOST;
                this.loseReason = 'MISSING DATA! Not all checkpoints were collected';
            }
        }
    },

    // Aktualizuj pojedynczego ludzika
    updateStickman(stickman) {
        const level = this.getCurrentLevel();

        // Oblicz nachylenie i predkosc
        const slope = this.calculateSlopeForStickman(stickman, stickman.x);
        const angle = Math.atan(slope);
        const speedMultiplier = this.mapRange(angle, -Math.PI / 2, Math.PI / 2, 2.5, 0.2);
        const actualSpeed = level.baseSpeed * speedMultiplier;

        // Zwieksz czas
        const newX = stickman.x + actualSpeed;

        // Sprawdz czy przechodzimy przez granice przedzialu
        if (this.hasIntervals()) {
            const boundaries = this.getIntervalBoundaries();
            for (const boundary of boundaries) {
                if (stickman.x < boundary && newX >= boundary) {
                    // Sprawdz ciaglosc w tym punkcie
                    const continuityCheck = this.checkContinuityAtPoint(boundary, stickman.paramValue);
                    if (!continuityCheck.ok) {
                        stickman.active = false;
                        if (stickman.isMain) {
                            this.state = GameState.FALLING;
                            this.loseReason = `FALL! You fell into the gap between intervals!`;
                        }
                        return;
                    }
                }
            }
        }

        stickman.x = newX;

        // Oblicz pozycje Y
        const y = this.evaluateForStickman(stickman, stickman.x);

        if (y === null || isNaN(y) || y === undefined) {
            if (level.allowDomainGaps) {
                stickman.y = null;
                return;
            }
            stickman.active = false;
            if (stickman.isMain) {
                this.state = GameState.FALLING;
                this.loseReason = 'FALL! You rode off into the void!';
            }
            return;
        }

        stickman.y = y;
        stickman.angle = angle;

        // Blokada analityczna - tylko dla głównego ludzika (anti-cheat)
        if (stickman.isMain) {
            if (level.hasBlockade && this.blockadeFormula) {
                if (level.blockadeType === 'circle') {
                    const stickH = 0.888;
                    const samples = 5;
                    let crashed = false;

                    for (let s = 0; s <= samples; s++) {
                        const t = s / samples;
                        const px = stickman.x - Math.sin(angle) * stickH * t;
                        const py = stickman.y + Math.cos(angle) * stickH * t;

                        const val = this.evaluateAt(this.blockadeFormula, px);
                        if (val === null || py === null || isNaN(py)) continue;

                        const sign = py * py - val;

                        if (!stickman._circleBodySigns) stickman._circleBodySigns = [];
                        const prev = stickman._circleBodySigns[s];

                        if (prev !== undefined) {
                            if ((prev > 0 && sign <= 0) || (prev <= 0 && sign > 0)) {
                                crashed = true;
                            }
                        }
                        stickman._circleBodySigns[s] = sign;
                    }

                    if (crashed) {
                        this.state = GameState.CRASHING;
                        this.crashTime = Date.now();
                        this.loseReason = 'BUMP! You broke through the circular barrier';
                        return;
                    }
                } else {
                    const blockadeYs = this.getBlockadeYValues(stickman.x);
                    for (const blockadeY of blockadeYs) {
                        if (Math.abs(stickman.y - blockadeY) <= level.tolerance) {
                            this.state = GameState.CRASHING;
                            this.crashTime = Date.now();
                            this.loseReason = 'BUMP! You hit the barrier';
                            return;
                        }
                    }
                }
            }
        }

        // Sprawdz kolizje z hazardami - dla wszystkich ludzikow
        // Oblicz wirtualną pozycję czubka głowy pod odchyleniem
        const stickHeight = 0.888;
        const headX = stickman.x - Math.sin(angle) * stickHeight;
        const headY = stickman.y + Math.cos(angle) * stickHeight;

        for (const hazard of level.hazards) {
            let insideHazard = false;

            const poly = hazard.polygon || [
                { x: hazard.xMin, y: hazard.yMin },
                { x: hazard.xMax, y: hazard.yMin },
                { x: hazard.xMax, y: hazard.yMax },
                { x: hazard.xMin, y: hazard.yMax }
            ];

            insideHazard = isPointInPolygon(stickman.x, stickman.y, poly);

            if (!insideHazard) {
                for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
                    if (lineSegmentsIntersect(stickman.x, stickman.y, headX, headY, poly[i].x, poly[i].y, poly[j].x, poly[j].y)) {
                        insideHazard = true;
                        break;
                    }
                }
            }

            if (insideHazard) {
                if (stickman.isMain) {
                    this.state = GameState.CRASHING;
                    this.crashTime = Date.now();
                    this.loseReason = hazard.polygon ? 'CRASH! You slammed into a geometry obstacle!' : 'CRASH! You smashed into a solid wall!';
                } else {
                    stickman.active = false;
                }
                return;
            }
        }

        // Sprawdz timed hazards - dla wszystkich ludzikow
        // Kolizja sprawdza cały zakres ciała (stopy + głowa), tak jak przeszkody poligonowe
        const bodyXMin = Math.min(stickman.x, headX);
        const bodyXMax = Math.max(stickman.x, headX);
        const bodyYMin = Math.min(stickman.y, headY);
        const bodyYMax = Math.max(stickman.y, headY);

        for (const th of this.activeTimedHazards) {
            if (th.active) {
                const direction = th.direction || 'top';

                if (direction === 'top' || direction === 'bottom') {
                    // Laser pionowy: czy zakres x ciała pokrywa się z kolumną lasera?
                    if (bodyXMax >= th.x - 0.44 && bodyXMin <= th.x + 0.44) {
                        let protected = false;

                        if (direction === 'top') {
                            // Laser z góry: dach musi być nad głową (najwyższy punkt ciała)
                            if (th.impactY !== null && th.impactY > bodyYMax) {
                                protected = true;
                            }
                        } else if (direction === 'bottom') {
                            // Laser z dołu: podłoga musi być pod stopami (najniższy punkt ciała)
                            if (th.impactY !== null && th.impactY < bodyYMin) {
                                protected = true;
                            }
                        }

                        if (!protected) {
                            if (stickman.isMain) {
                                this.state = GameState.CRASHING;
                                this.crashTime = Date.now();
                                this.loseReason = 'ZAP! Crushed by a vertical beam';
                            } else {
                                stickman.active = false;
                            }
                            return;
                        }
                    }
                }
                else if (direction === 'left' || direction === 'right') {
                    // Laser poziomy: czy zakres y ciała pokrywa się z rzędem lasera?
                    if (bodyYMax >= th.y - 0.44 && bodyYMin <= th.y + 0.44) {
                        let protected = false;

                        if (direction === 'left' && th.impactX !== null && stickman.x > th.impactX) {
                            protected = true;
                        } else if (direction === 'right' && th.impactX !== null && stickman.x < th.impactX) {
                            protected = true;
                        }

                        if (!protected) {
                            if (stickman.isMain) {
                                this.state = GameState.CRASHING;
                                this.crashTime = Date.now();
                                this.loseReason = 'ZAP! Drilled through by a horizontal beam';
                            } else {
                                stickman.active = false;
                            }
                            return;
                        }
                    }
                }
            }
        }

        // Jesli nie-glowny ludzik doszedl do mety, dezaktywuj go
        if (!stickman.isMain && stickman.x >= level.meta.x) {
            stickman.finished = true;
        }
    },

    // Sprawdz ciaglosc w konkretnym punkcie
    checkContinuityAtPoint(x, paramValue) {
        const level = this.getCurrentLevel();

        let leftInterval = null;
        let rightInterval = null;

        for (const interval of level.intervals) {
            if (interval.max === x) leftInterval = interval;
            if (interval.min === x) rightInterval = interval;
        }

        if (leftInterval && rightInterval) {
            const leftFormula = this.formulas[leftInterval.id];
            const rightFormula = this.formulas[rightInterval.id];

            const leftY = this.evaluateAt(leftFormula, x, paramValue);
            const rightY = this.evaluateAt(rightFormula, x, paramValue);

            if (leftY === null || rightY === null) {
                return { ok: false };
            }

            if (Math.abs(leftY - rightY) > level.tolerance) {
                return { ok: false };
            }
        }

        return { ok: true };
    },

    // Sprawdz kolizje z pickupami — logika formulowa (niezalezna od klatek)
    // Pickup zebrany gdy |f(pickup.x) - pickup.y| <= tolerance
    // Sprawdzamy obustronnie (pickup.x ± eps) by obsluzyc granice przedzialow i nieciaglosci
    checkPickupCollisions() {
        const level = this.getCurrentLevel();
        const pickups = level.pickups || [];

        for (let i = 0; i < pickups.length; i++) {
            if (this.pickupsCollected[i]) continue;

            const pickup = pickups[i];

            for (const stickman of this.stickmen) {
                if (!stickman.active) continue;
                // Sprawdzaj dopiero gdy ludzik dojdzie do argumentu x pickupa
                if (stickman.x < pickup.x) continue;

                // Ewaluuj dokładnie w pickup.x; fallback na granice tylko przy wyrwie w dziedzinie (null)
                const exactY = this.evaluateForStickman(stickman, pickup.x);
                let dist;
                if (exactY !== null) {
                    dist = Math.abs(exactY - pickup.y);
                } else {
                    const eps = 0.0001;
                    const leftY = this.evaluateForStickman(stickman, pickup.x - eps);
                    const rightY = this.evaluateForStickman(stickman, pickup.x + eps);
                    const leftDist = leftY !== null ? Math.abs(leftY - pickup.y) : Infinity;
                    const rightDist = rightY !== null ? Math.abs(rightY - pickup.y) : Infinity;
                    dist = Math.min(leftDist, rightDist);
                }

                if (dist <= level.tolerance) {
                    this.pickupsCollected[i] = true;
                    this.pickupDistances[i] = dist;
                    break;
                }
            }
        }
    },

    // Aktualizuj animacje spadania
    updateFalling() {
        for (const stickman of this.stickmen) {
            if (!stickman.active) continue;

            stickman.velocityY += 0.3;
            stickman.y -= stickman.velocityY;
            stickman.angle += 0.1;

            if (stickman.y < -20) {
                stickman.active = false;
            }
        }

        // Jesli wszyscy spadli - koniec
        const anyActive = this.stickmen.some(s => s.active);
        if (!anyActive) {
            this.state = GameState.LOST;
        }
    },

    // Aktualizuj stan timed hazards
    updateTimedHazards() {
        const level = this.getCurrentLevel();
        const elapsed = Date.now() - this.simulationStartTime;
        const hazardsList = level.timedHazards || [];

        this.activeTimedHazards = hazardsList.map(th => {
            const cycleTime = elapsed % th.interval;
            const cooldownTime = th.interval - th.duration;

            // Jesli czas przekroczyl czas ladowania (cooldown), laser staje sie grozny
            const active = cycleTime >= cooldownTime;

            // Postep "ladowania" to czas od 0 do cooldownTime. Po jego uplywie osiaga 1 i laser tnie mape.
            let loadingProgress = 1;
            if (cycleTime < cooldownTime) {
                loadingProgress = cycleTime / cooldownTime;
            }

            const dir = th.direction || 'top';

            // Obliczamy punkt uderzenia w ewentualną blokadę by obrobic rysowanie
            let impactY = null;
            let impactX = null;

            if (level.hasBlockade && this.blockadeFormula) {
                const viewRange = level.viewRange || { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

                if (dir === 'top' || dir === 'bottom') {
                    const bYs = this.getBlockadeYValues(th.x);
                    // Filtruj: blokada działa TYLKO gdy jest widoczna w ramce
                    const visibleYs = bYs.filter(y => y >= viewRange.yMin && y <= viewRange.yMax);
                    // Dla lasera z góry: wybierz najwyższy punkt blokady (pierwszy kontakt)
                    // Dla lasera z dołu: wybierz najniższy punkt blokady
                    if (visibleYs.length > 0) {
                        impactY = dir === 'top' ? Math.max(...visibleYs) : Math.min(...visibleYs);
                    }
                } else if (dir === 'left' || dir === 'right') {
                    // Startujemy skan osi X w poszukiwaniu funkcji przecinajacej prosta pozioma y = th.y
                    const viewRange = level.viewRange || { xMin: -10, xMax: 10 };
                    const step = 0.1;
                    let foundX = null;
                    let prevDiff = null;

                    if (dir === 'left') {
                        // Skanujemy od lewej do prawej az do ekranu xMax
                        for (let x = viewRange.xMin - 1; x <= viewRange.xMax + 1; x += step) {
                            const curY = this.evaluateAt(this.blockadeFormula, x);
                            if (curY !== null) {
                                const diff = curY - th.y;
                                if (prevDiff !== null && ((prevDiff <= 0 && diff >= 0) || (prevDiff >= 0 && diff <= 0))) {
                                    foundX = x - step / 2; // Przemieszczenie na punkt zerowy (aproksymowane skrzyzowanie)
                                    break;
                                }
                                prevDiff = diff;
                            }
                        }
                    } else if (dir === 'right') {
                        // Skanujemy od prawej do lewej az do ekranu xMin
                        for (let x = viewRange.xMax + 1; x >= viewRange.xMin - 1; x -= step) {
                            const curY = this.evaluateAt(this.blockadeFormula, x);
                            if (curY !== null) {
                                const diff = curY - th.y;
                                if (prevDiff !== null && ((prevDiff <= 0 && diff >= 0) || (prevDiff >= 0 && diff <= 0))) {
                                    foundX = x + step / 2;
                                    break;
                                }
                                prevDiff = diff;
                            }
                        }
                    }
                    // Blokada działa TYLKO gdy przecięcie jest widoczne w ramce
                    if (foundX !== null && foundX >= viewRange.xMin && foundX <= viewRange.xMax) {
                        impactX = foundX;
                    }
                }
            }
            return { ...th, active, cycleTime, impactY, impactX, direction: dir, loadingProgress };
        });
    },

    // Oblicz nachylenie funkcji dla ludzika
    calculateSlopeForStickman(stickman, x) {
        const dx = 0.01;
        const y1 = this.evaluateForStickman(stickman, x);
        const y2 = this.evaluateForStickman(stickman, x + dx);

        if (y1 === null || y2 === null) return 0;
        return (y2 - y1) / dx;
    },

    // Mapowanie wartosci z jednego zakresu na drugi
    mapRange(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    },

    // Oblicz wartosc funkcji z parametrem
    evaluateAt(formula, x, paramValue = 0) {
        if (!formula || formula.trim() === '') return null;

        try {
            const level = this.getCurrentLevel();
            const paramName = this.hasParameter() ? level.parameter.name : 'a';

            const scope = { x: x };
            scope[paramName] = paramValue;

            const preparedFormula = formula.replace(/ln\(/g, 'log(');
            const result = math.evaluate(preparedFormula, scope);
            if (typeof result === 'number' && isFinite(result) && !isNaN(result)) {
                return result;
            }
            return null;
        } catch (error) {
            return null;
        }
    },

    // Dla kompatybilnosci wstecznej - oblicz dla glownego ludzika
    getMainStickmanPosition() {
        const main = this.stickmen.find(s => s.isMain);
        if (main) {
            return { x: main.x, y: main.y, angle: main.angle };
        }
        return { x: 0, y: 0, angle: 0 };
    },

    // Nawigacja poziomow
    nextLevel() {
        if (this.currentLevel < LEVELS.length - 1) {
            this.currentLevel++;
            this.resetSimulation();
            return true;
        }
        return false;
    },

    hasMoreLevels() {
        return this.currentLevel < LEVELS.length - 1;
    },

    getLevelNumber() {
        return this.currentLevel + 1;
    },

    getTotalLevels() {
        return LEVELS.length;
    },

    isLevelCompleted(levelIndex) {
        return this.completedLevels.has(levelIndex);
    },

    saveProgress() {
        try {
            const data = { completed: Array.from(this.completedLevels), scores: this.levelScores };
            localStorage.setItem('interpolate_progress', JSON.stringify(data));
        } catch (e) { }
    },

    loadProgress() {
        try {
            const raw = localStorage.getItem('interpolate_progress');
            if (raw) {
                const data = JSON.parse(raw);
                // Obsługa starego formatu (tablica) i nowego (obiekt)
                if (Array.isArray(data)) {
                    this.completedLevels = new Set(data);
                } else {
                    this.completedLevels = new Set(data.completed || []);
                    this.levelScores = data.scores || {};
                }
            }
        } catch (e) { }
    },

    getTotalPoints() {
        return Object.values(this.levelScores).reduce((a, b) => a + b, 0);
    },

    // Oblicz wynik po ukonczeniu levelu
    calculateScore() {
        const level = this.getCurrentLevel();
        const ref = typeof SCORING_DATA !== 'undefined' ? SCORING_DATA[this.currentLevel] : null;
        if (!ref) return null;

        // === CZAS ===
        const T = this.simulationTicks / 60;
        const ratio_t = T / ref.bestTime;
        const timeScore = 100 * Math.exp(-1.5 * (ratio_t - 1));

        // 3★ = T ≤ bestTime; 2★ = T ≤ bestTime * 1.6 (proporcjonalne — maly prog → maly margines)
        const timeStars = ratio_t <= 1 ? 3 : ratio_t <= 1.6 ? 2 : 1;

        // === DOKLADNOSC (start + pickupy + meta) ===
        const allDists = [];
        if (this.startDist !== null) allDists.push(this.startDist);
        for (const d of this.pickupDistances) {
            if (d !== null) allDists.push(d);
        }
        if (this.metaDist !== null) allDists.push(this.metaDist);

        let accScore = 100;
        if (allDists.length > 0) {
            const avgDist = allDists.reduce((a, b) => a + b, 0) / allDists.length;
            const r = avgDist / level.tolerance;
            // Skala: ideał (r=0) = 100, base bez bonusu ~40*exp(-1.2r)
            accScore = 40 * Math.exp(-1.2 * r) + 60 * Math.exp(-30 * Math.sqrt(r));
        }
        const accStars = accScore >= 80 ? 3 : accScore >= 30 ? 2 : 1;

        // === PROSTOTA (suma dlugosci wszystkich wpisanych wzorow + blokada) ===
        let L = 0;
        for (const f of this.formulas) {
            if (f) L += f.trim().length;
        }
        if (this.blockadeFormula) L += this.blockadeFormula.trim().length;

        const ratio_l = ref.bestFormulaLen > 0 ? L / ref.bestFormulaLen : 1;
        const formulaScore = 100 * Math.exp(-0.57 * (ratio_l - 1));

        // 3★ = L ≤ bestFormulaLen; 2★ = L ≤ bestFormulaLen * 1.8
        const formulaStars = ratio_l <= 1 ? 3 : ratio_l <= 1.8 ? 2 : 1;

        // === PUNKTY (wagi wbudowane w mnozniki: 47/29/19 ≈ 50/30/20%) ===
        const timePoints    = Math.round(timeScore    * 47);  // max 4700
        const accPoints     = Math.round(accScore     * 29);  // max 2900
        const formulaPoints = Math.round(formulaScore * 19);  // max 1900
        const totalPoints   = timePoints + accPoints + formulaPoints;

        // Srednia gwiazdek z krokiem 0.5
        const avg = (timeStars + accStars + formulaStars) / 3;
        const totalStars = Math.round(avg * 2) / 2;

        return {
            timePoints, accPoints, formulaPoints, totalPoints,
            timeStars, accStars, formulaStars, totalStars,
            T: Math.round(T * 10) / 10, L
        };
    }
};
