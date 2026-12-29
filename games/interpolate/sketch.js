// Renderowanie p5.js dla gry Interpolate - z obsluga przedzialow i parametrow

let canvas;
let winScreen, loseScreen;
let nextLevelBtn, retryBtn, playBtn, resetBtn;
let levelNumberDisplay;
let mainMenu, gameContainer;
let backToMenuBtn;
let keyboardContainer;
let collectedCount, totalCount;
let canvasArea;

// Konfiguracja kolorow
const GRID_COLOR = '#1a1a1a';
const AXIS_COLOR = '#333333';
const FUNCTION_COLOR = '#00ffff';
const PICKUP_COLOR = '#ffff00';
const PICKUP_COLLECTED_COLOR = '#00ff00';
const HAZARD_COLOR = 'rgba(255, 0, 0, 0.3)';
const HAZARD_BORDER_COLOR = '#ff0000';
const START_COLOR = '#00ff00';
const META_COLOR = '#ff00ff';
const TIMED_HAZARD_COLOR = '#ff6600';
const PLATFORM_COLOR = '#00aa00';
const BOUNDARY_COLOR = '#666666';

// Domyslny viewRange (dla kompatybilnosci)
const DEFAULT_VIEW_RANGE = { xMin: -10, xMax: 10, yMin: -8, yMax: 8 };

// Stan gry
let currentFormulas = [''];
let isInGame = false;

// Funkcja obliczajaca dynamiczny rozmiar jednostki na podstawie viewRange
function getUnitSize() {
    const level = GameEngine.getCurrentLevel();
    const viewRange = level && level.viewRange ? level.viewRange : DEFAULT_VIEW_RANGE;

    const xRange = viewRange.xMax - viewRange.xMin;
    const yRange = viewRange.yMax - viewRange.yMin;

    // Dobierz unitSize tak, zeby caly viewRange miesil sie w canvas
    const unitSizeX = width / xRange;
    const unitSizeY = height / yRange;

    return Math.min(unitSizeX, unitSizeY);
}

// Funkcja obliczajaca przesuniecie centrum (dla niesymetrycznych zakresow)
function getCenterOffset() {
    const level = GameEngine.getCurrentLevel();
    const viewRange = level && level.viewRange ? level.viewRange : DEFAULT_VIEW_RANGE;
    const unitSize = getUnitSize();

    // Srodek viewRange
    const viewCenterX = (viewRange.xMin + viewRange.xMax) / 2;
    const viewCenterY = (viewRange.yMin + viewRange.yMax) / 2;

    // Przesuniecie od geometrycznego centrum canvas
    return {
        x: -viewCenterX * unitSize,
        y: viewCenterY * unitSize
    };
}

// Funkcja zwracajaca wspolczynnik skalowania elementow gry
function getElementScale() {
    const unitSize = getUnitSize();
    // Bazowy rozmiar jednostki to 45px - skaluj elementy proporcjonalnie
    return unitSize / 45;
}

function setup() {
    GameEngine.loadProgress();

    // Pobierz elementy DOM
    winScreen = document.getElementById('win-screen');
    loseScreen = document.getElementById('lose-screen');
    nextLevelBtn = document.getElementById('next-level-btn');
    winMenuBtn = document.getElementById('win-menu-btn');
    winCloseBtn = document.getElementById('win-close-btn');
    retryBtn = document.getElementById('retry-btn');
    playBtn = document.getElementById('play-btn');
    stopBtn = document.getElementById('stop-btn');
    restartBtn = document.getElementById('restart-btn');
    levelNumberDisplay = document.getElementById('level-number');
    mainMenu = document.getElementById('main-menu');
    gameContainer = document.getElementById('game-container');
    backToMenuBtn = document.getElementById('back-to-menu');
    keyboardContainer = document.getElementById('keyboard-container');
    collectedCount = document.getElementById('collected-count');
    totalCount = document.getElementById('total-count');
    canvasArea = document.getElementById('canvas-area');

    // Oblicz rozmiar canvas na podstawie dostepnego miejsca
    const canvasSize = calculateCanvasSize();
    canvas = createCanvas(canvasSize.width, canvasSize.height);
    canvas.parent('canvas-container');

    Keyboard.init('keyboard-container', 'formula-text', onFormulaChange);

    nextLevelBtn.addEventListener('click', goToNextLevel);
    winMenuBtn.addEventListener('click', showMainMenu);
    winCloseBtn.addEventListener('click', closeWinScreenAndRestart);
    retryBtn.addEventListener('click', retryLevel);
    playBtn.addEventListener('click', togglePlay);
    stopBtn.addEventListener('click', pauseSimulation);
    restartBtn.addEventListener('click', retryLevelKeepFormulas);
    backToMenuBtn.addEventListener('click', showMainMenu);

    renderLevelList();
    showMainMenu();
}

function calculateCanvasSize() {
    const sidebar = document.getElementById('sidebar');
    const sidebarWidth = sidebar ? sidebar.offsetWidth : 280;

    const availableWidth = windowWidth - sidebarWidth - 20;
    const availableHeight = windowHeight - 20;

    const canvasWidth = min(availableWidth, 1200);
    const canvasHeight = min(availableHeight, 900);

    return { width: canvasWidth, height: canvasHeight };
}

function draw() {
    if (!isInGame) return;

    background('#0a0a0a');

    // Dynamiczne centrum z uwzglednieniem viewRange
    const offset = getCenterOffset();
    const centerX = width / 2 + offset.x;
    const centerY = height / 2 + offset.y;

    // Aktualizuj symulacje
    if (GameEngine.state === GameState.SIMULATING || GameEngine.state === GameState.FALLING || GameEngine.state === GameState.CRASHING) {
        GameEngine.updateSimulation();
        updatePickupCounter();

        if (GameEngine.state === GameState.WON) {
            showWinScreen();
        } else if (GameEngine.state === GameState.LOST) {
            showLoseScreen();
        }
    }

    drawGrid(centerX, centerY);
    drawAxes(centerX, centerY);
    drawIntervalBoundaries(centerX, centerY);
    drawHazards(centerX, centerY);
    drawTimedHazards(centerX, centerY);
    drawBlockade(centerX, centerY);
    drawAllFunctions(centerX, centerY);
    drawPickups(centerX, centerY);
    drawStartPlatform(centerX, centerY);
    drawStartMeta(centerX, centerY);

    // Rysuj patyczakow
    if (GameEngine.state === GameState.EDITING) {
        drawStickmanOnPlatform(centerX, centerY);
    } else if (GameEngine.state === GameState.SIMULATING ||
        GameEngine.state === GameState.FALLING ||
        GameEngine.state === GameState.CRASHING ||
        GameEngine.state === GameState.WON ||
        GameEngine.state === GameState.LOST ||
        GameEngine.state === GameState.PAUSED) {
        drawAllStickmen(centerX, centerY);
    }
}

function drawGrid(centerX, centerY) {
    const unitSize = getUnitSize();

    stroke(GRID_COLOR);
    strokeWeight(1);

    for (let x = centerX % unitSize; x < width; x += unitSize) {
        line(x, 0, x, height);
    }

    for (let y = centerY % unitSize; y < height; y += unitSize) {
        line(0, y, width, y);
    }
}

function drawAxes(centerX, centerY) {
    const unitSize = getUnitSize();
    const level = GameEngine.getCurrentLevel();
    const viewRange = level && level.viewRange ? level.viewRange : DEFAULT_VIEW_RANGE;

    stroke(AXIS_COLOR);
    strokeWeight(2);

    line(0, centerY, width, centerY);
    line(centerX, 0, centerX, height);

    fill(AXIS_COLOR);
    noStroke();
    triangle(width - 10, centerY - 5, width - 10, centerY + 5, width, centerY);
    triangle(centerX - 5, 10, centerX + 5, 10, centerX, 0);

    textSize(13); // Powiększono ticks
    fill('#777777'); // Lepszy kontrast
    // Rysuj etykiety tylko dla widocznego zakresu
    const minLabel = Math.floor(viewRange.xMin) - 2;
    const maxLabel = Math.ceil(viewRange.xMax) + 2;

    for (let i = minLabel; i <= maxLabel; i++) {
        if (i !== 0) {
            let px = centerX + i * unitSize;
            let py = centerY - i * unitSize;

            if (px > 15 && px < width - 15) {
                text(i, px, centerY + 16);
            }
            if (py > 15 && py < height - 15) {
                text(i, centerX - 18, py + 4);
            }
        }
    }
}

// Rysuj granice przedzialow
function drawIntervalBoundaries(centerX, centerY) {
    if (!GameEngine.hasIntervals()) return;

    const unitSize = getUnitSize();
    const boundaries = GameEngine.getIntervalBoundaries();

    for (const boundary of boundaries) {
        if (!isFinite(boundary)) continue;

        const px = centerX + boundary * unitSize;

        // Przerywana linia pionowa
        stroke(BOUNDARY_COLOR);
        strokeWeight(2);
        drawingContext.setLineDash([8, 8]);
        line(px, 0, px, height);
        drawingContext.setLineDash([]);

        // Etykieta
        fill(BOUNDARY_COLOR);
        noStroke();
        textSize(10);
        textAlign(CENTER, TOP);
        text(`x=${boundary}`, px, 10);
    }
}

function drawHazards(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const unitSize = getUnitSize();
    const hazardsList = level.hazards || [];

    for (const hazard of hazardsList) {
        fill(HAZARD_COLOR);
        stroke(HAZARD_BORDER_COLOR);
        strokeWeight(2);

        if (hazard.polygon) {
            beginShape();
            for (const p of hazard.polygon) {
                const px = centerX + p.x * unitSize;
                const py = centerY - p.y * unitSize;
                vertex(px, py);
            }
            endShape(CLOSE);

            drawingContext.shadowBlur = 8;
            drawingContext.shadowColor = HAZARD_BORDER_COLOR;
            beginShape();
            for (const p of hazard.polygon) {
                const px = centerX + p.x * unitSize;
                const py = centerY - p.y * unitSize;
                vertex(px, py);
            }
            endShape(CLOSE);
        } else {
            const x1 = centerX + hazard.xMin * unitSize;
            const x2 = centerX + hazard.xMax * unitSize;
            const y1 = centerY - hazard.yMax * unitSize;
            const y2 = centerY - hazard.yMin * unitSize;

            rect(x1, y1, x2 - x1, y2 - y1);

            drawingContext.shadowBlur = 8;
            drawingContext.shadowColor = HAZARD_BORDER_COLOR;
            noFill();
            rect(x1, y1, x2 - x1, y2 - y1);
        }
        drawingContext.shadowBlur = 0;
    }
}

function drawBlockade(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level || !level.hasBlockade || !GameEngine.blockadeFormula) return;

    const unitSize = getUnitSize();
    const viewRange = level.viewRange || DEFAULT_VIEW_RANGE;

    stroke('#ffaa00');
    strokeWeight(4);
    drawingContext.setLineDash([10, 10]);
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = '#ffaa00';

    const yClipMax = viewRange.yMax + 1;
    const yClipMin = viewRange.yMin - 1;

    if (level.blockadeType === 'circle') {
        // Górna i dolna połowa ZAWSZE w osobnych kształtach — brak pionowej kreski przy asymptotach.
        // Wierzchołki poza viewRange (+ margines 1j) traktowane jak null → łamanie kształtu.

        beginShape();
        noFill();
        let prevUpperValid = false;
        for (let x = viewRange.xMin; x <= viewRange.xMax; x += 0.05) {
            const val = GameEngine.evaluateAt(GameEngine.blockadeFormula, x);
            const sqrtVal = (val !== null && val >= 0) ? Math.sqrt(val) : null;
            const inRange = sqrtVal !== null && sqrtVal <= yClipMax;
            if (inRange) {
                if (!prevUpperValid) { endShape(); beginShape(); noFill(); }
                vertex(centerX + x * unitSize, centerY - sqrtVal * unitSize);
                prevUpperValid = true;
            } else {
                prevUpperValid = false;
            }
        }
        endShape();

        beginShape();
        noFill();
        let prevLowerValid = false;
        for (let x = viewRange.xMax; x >= viewRange.xMin; x -= 0.05) {
            const val = GameEngine.evaluateAt(GameEngine.blockadeFormula, x);
            const sqrtVal = (val !== null && val >= 0) ? Math.sqrt(val) : null;
            const inRange = sqrtVal !== null && sqrtVal <= -yClipMin;
            if (inRange) {
                if (!prevLowerValid) { endShape(); beginShape(); noFill(); }
                vertex(centerX + x * unitSize, centerY + sqrtVal * unitSize);
                prevLowerValid = true;
            } else {
                prevLowerValid = false;
            }
        }
        endShape();
    } else {
        // Zwykła blokada — łamiemy kształt przy null i przy wyjściu poza viewRange
        beginShape();
        noFill();
        let prevValid = false;
        for (let x = viewRange.xMin; x <= viewRange.xMax; x += 0.1) {
            const y = GameEngine.evaluateAt(GameEngine.blockadeFormula, x);
            const inRange = y !== null && y >= yClipMin && y <= yClipMax;
            if (inRange) {
                if (!prevValid) { endShape(); beginShape(); noFill(); }
                vertex(centerX + x * unitSize, centerY - y * unitSize);
                prevValid = true;
            } else {
                prevValid = false;
            }
        }
        endShape();
    }

    drawingContext.setLineDash([]);
    drawingContext.shadowBlur = 0;
}

function drawTimedHazards(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level || !level.timedHazards) return;

    const unitSize = getUnitSize();
    const scale = getElementScale();
    const isSimulating = GameEngine.state === GameState.SIMULATING || GameEngine.state === GameState.PAUSED;
    const showHazards = GameEngine.state === GameState.SIMULATING || GameEngine.state === GameState.CRASHING || GameEngine.state === GameState.LOST || GameEngine.state === GameState.PAUSED;
    const timedHazardsList = level.timedHazards || [];

    for (let i = 0; i < timedHazardsList.length; i++) {
        const th = timedHazardsList[i];
        const dir = th.direction || 'top';

        let isActive = false;
        let loadingProgress = 0;
        let impactY = null;
        let impactX = null;

        if (showHazards && GameEngine.activeTimedHazards[i]) {
            const activeTh = GameEngine.activeTimedHazards[i];
            isActive = activeTh.active;
            loadingProgress = activeTh.loadingProgress;
            impactY = activeTh.impactY;
            impactX = activeTh.impactX;
        }

        const warningAlpha = isSimulating ? (sin(frameCount * 0.2) * 0.3 + 0.7) : 0.5;
        fill(`rgba(255, 102, 0, ${warningAlpha})`);
        noStroke();

        // 1. Obliczenie pozycji UI ostrzeżenia / startowej krawedzi
        let warningX, warningY;
        const warnMargin = 30 * scale;

        let px = centerX + (th.x || 0) * unitSize; // Dla top/bottom: stala wspolrzedna to x
        let py = centerY - (th.y || 0) * unitSize; // Dla left/right: stala wspolrzedna to y

        // Rysowanie ikony ostrzezenia (wykrzyknik w trójkącie)
        if (dir === 'top') {
            warningX = px; warningY = warnMargin;
            triangle(warningX - 12 * scale, warningY + 20 * scale, warningX + 12 * scale, warningY + 20 * scale, warningX, warningY);
        } else if (dir === 'bottom') {
            warningX = px; warningY = height - warnMargin;
            triangle(warningX - 12 * scale, warningY - 20 * scale, warningX + 12 * scale, warningY - 20 * scale, warningX, warningY);
        } else if (dir === 'left') {
            warningX = warnMargin; warningY = py;
            triangle(warningX + 20 * scale, warningY - 12 * scale, warningX + 20 * scale, warningY + 12 * scale, warningX, warningY);
        } else if (dir === 'right') {
            warningX = width - warnMargin; warningY = py;
            triangle(warningX - 20 * scale, warningY - 12 * scale, warningX - 20 * scale, warningY + 12 * scale, warningX, warningY);
        }

        fill('#0a0a0a');
        textSize(14 * scale);
        textAlign(CENTER, CENTER);
        if (dir === 'top') text('!', warningX, warningY + 12 * scale);
        else if (dir === 'bottom') text('!', warningX, warningY - 12 * scale);
        else if (dir === 'left') text('!', warningX + 12 * scale, warningY);
        else if (dir === 'right') text('!', warningX - 12 * scale, warningY);

        // Jeszcze wiekszy mrugajacy blask jezeli laser strzela (czysta wizualizacja "gwiezdne wojny")
        if (isActive) {
            const hazardWidthUnits = 0.88; // Szerokosc pokrycia fizycznego 0.88 unita by sprostowac do uderzen
            const hazardWidthPx = hazardWidthUnits * unitSize;

            fill(isSimulating ? `rgba(255, 0, 0, ${sin(frameCount * 0.8) * 0.2 + 0.5})` : 'rgba(255, 0, 0, 0.6)');
            noStroke();

            beginShape();

            if (dir === 'top' || dir === 'bottom') {
                // Pionowo
                let laserStartPy = dir === 'top' ? centerY - 10 * unitSize : centerY + 10 * unitSize;
                let laserEndLeftPy = dir === 'top' ? centerY + 10 * unitSize : centerY - 10 * unitSize;
                let laserEndRightPy = laserEndLeftPy;

                // Ciecie na dwoch brzegach paska x (wspolrzedna - pole x i pole x)
                if (GameEngine.blockadeFormula) {
                    const levelObj = GameEngine.getCurrentLevel();
                    if (levelObj && levelObj.hasBlockade) {
                        const vr = levelObj.viewRange || { yMin: -10, yMax: 10 };
                        const bYs = GameEngine.getBlockadeYValues((th.x || 0) - hazardWidthUnits / 2);
                        const bYs2 = GameEngine.getBlockadeYValues((th.x || 0) + hazardWidthUnits / 2);

                        // Filtruj do widocznej ramki
                        const visYs = bYs.filter(y => y >= vr.yMin && y <= vr.yMax);
                        const visYs2 = bYs2.filter(y => y >= vr.yMin && y <= vr.yMax);

                        // Dla lasera z góry — bierzemy najwyższy punkt blokady (pierwszy kontakt)
                        // Dla lasera z dołu — bierzemy najniższy
                        const pickFn = dir === 'top' ? Math.max : Math.min;
                        if (visYs.length > 0) {
                            laserEndLeftPy = centerY - pickFn(...visYs) * unitSize;
                        }
                        if (visYs2.length > 0) {
                            laserEndRightPy = centerY - pickFn(...visYs2) * unitSize;
                        }
                    }
                }

                // Rysujemy kwadrat pędzący
                vertex(px - hazardWidthPx / 2, laserStartPy);
                vertex(px + hazardWidthPx / 2, laserStartPy);
                vertex(px + hazardWidthPx / 2, laserEndRightPy);
                vertex(px - hazardWidthPx / 2, laserEndLeftPy);

            } else {
                // Poziomo
                let laserStartPx = dir === 'left' ? centerX - 15 * unitSize : centerX + 15 * unitSize;
                let laserEndPx = dir === 'left' ? centerX + 15 * unitSize : centerX - 15 * unitSize;

                let laserEndTopPx = laserEndPx;
                let laserEndBottomPx = laserEndPx;

                if (impactX !== null) {
                    const impactPixelX = centerX + impactX * unitSize;

                    // Nachylenie blokady w impactX — analogicznie do cięcia top/bottom po dwóch flankach
                    const dxSlope = 0.05;
                    const yPlus = GameEngine.blockadeFormula ? GameEngine.evaluateAt(GameEngine.blockadeFormula, impactX + dxSlope) : null;
                    const yMinus = GameEngine.blockadeFormula ? GameEngine.evaluateAt(GameEngine.blockadeFormula, impactX - dxSlope) : null;
                    const halfWidthUnits = hazardWidthUnits / 2;

                    let topEdgeX = impactPixelX;
                    let bottomEdgeX = impactPixelX;

                    if (yPlus !== null && yMinus !== null) {
                        const slope = (yPlus - yMinus) / (2 * dxSlope);
                        if (Math.abs(slope) > 0.05) {
                            // dX = dY / slope: górna krawędź lasera (wyższe y matematycznie) i dolna
                            topEdgeX = centerX + (impactX + halfWidthUnits / slope) * unitSize;
                            bottomEdgeX = centerX + (impactX - halfWidthUnits / slope) * unitSize;
                        }
                    }

                    laserEndTopPx = topEdgeX;
                    laserEndBottomPx = bottomEdgeX;
                    laserEndPx = impactPixelX;
                }

                vertex(laserStartPx, py - hazardWidthPx / 2);
                vertex(laserEndTopPx, py - hazardWidthPx / 2);
                vertex(laserEndBottomPx, py + hazardWidthPx / 2);
                vertex(laserStartPx, py + hazardWidthPx / 2);
            }

            endShape(CLOSE);
        }

        // Pasek postepu (ostrzegawczy przed laserem) ponizej wykrzyknika
        if (showHazards) {
            const barLength = 40 * scale;
            const barThick = 4 * scale;
            let barX, barY, bgW, bgH, fgW, fgH;

            if (dir === 'top') {
                barX = warningX - barLength / 2; barY = warningY + 25 * scale;
                bgW = barLength; bgH = barThick; fgW = barLength * loadingProgress; fgH = barThick;
            } else if (dir === 'bottom') {
                barX = warningX - barLength / 2; barY = warningY - 25 * scale - barThick;
                bgW = barLength; bgH = barThick; fgW = barLength * loadingProgress; fgH = barThick;
            } else if (dir === 'left') {
                barX = warningX + 25 * scale; barY = warningY - barLength / 2;
                bgW = barThick; bgH = barLength; fgW = barThick; fgH = barLength * loadingProgress;
            } else if (dir === 'right') {
                barX = warningX - 25 * scale - barThick; barY = warningY - barLength / 2;
                bgW = barThick; bgH = barLength; fgW = barThick; fgH = barLength * loadingProgress;
            }

            fill('#333'); noStroke();
            rect(barX, barY, bgW, bgH);

            fill(isActive ? '#ff0000' : '#ff6600');
            if (dir === 'left' || dir === 'right') {
                rect(barX, barY + (bgH - fgH), fgW, fgH); // Z dolu do gory kreska przy bocznych
            } else {
                rect(barX, barY, fgW, fgH);
            }
        }
    }
}

function drawPickups(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const unitSize = getUnitSize();
    const scale = getElementScale();
    const pickupsList = level.pickups || [];

    for (let i = 0; i < pickupsList.length; i++) {
        const pickup = pickupsList[i];
        const isCollected = GameEngine.pickupsCollected[i];

        const px = centerX + pickup.x * unitSize;
        const py = centerY - pickup.y * unitSize;

        if (isCollected) {
            fill(PICKUP_COLLECTED_COLOR);
            drawingContext.shadowBlur = 5;
            drawingContext.shadowColor = PICKUP_COLLECTED_COLOR;
            noStroke();
            circle(px, py, 8 * scale);
        } else {
            const pulseSize = (14 + sin(frameCount * 0.1) * 3) * scale;
            fill(PICKUP_COLOR);
            drawingContext.shadowBlur = 15;
            drawingContext.shadowColor = PICKUP_COLOR;
            noStroke();
            circle(px, py, pulseSize);

            fill('#0a0a0a');
            drawingContext.shadowBlur = 0;
            circle(px, py, 6 * scale);
        }

        // --- Sprawdzanie najechania myszka (Hover) ---
        const d = dist(mouseX, mouseY, px, py);
        if (d < 15 * scale) {
            // Rysuj tlo i tekst na hoverze
            push();
            fill('rgba(0, 0, 0, 0.8)');
            stroke(PICKUP_COLOR);
            strokeWeight(1);
            rect(px + 10, py - 30, 60, 20, 4);

            fill('#ffffff');
            noStroke();
            textSize(12);
            textAlign(CENTER, CENTER);
            text(`(${pickup.x}, ${pickup.y})`, px + 40, py - 20);
            pop();
        }

        drawingContext.shadowBlur = 0;
    }
}

function drawStartPlatform(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const unitSize = getUnitSize();
    const scale = getElementScale();

    const startX = centerX + level.start.x * unitSize;
    const startY = centerY - level.start.y * unitSize;

    const platformWidth = 60 * scale;
    const platformHeight = 8 * scale;

    fill('rgba(0, 170, 0, 0.3)');
    noStroke();
    rect(startX - platformWidth / 2 + 3 * scale, startY + 3 * scale, platformWidth, platformHeight, 2);

    fill(PLATFORM_COLOR);
    stroke('#00ff00');
    strokeWeight(2);
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = START_COLOR;
    rect(startX - platformWidth / 2, startY, platformWidth, platformHeight, 2);

    stroke('rgba(100, 255, 100, 0.8)');
    strokeWeight(1);
    line(startX - platformWidth / 2 + 5 * scale, startY + 2 * scale, startX + platformWidth / 2 - 5 * scale, startY + 2 * scale);

    drawingContext.shadowBlur = 0;
}

function drawStartMeta(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const unitSize = getUnitSize();
    const scale = getElementScale();

    const startX = centerX + level.start.x * unitSize;
    const startY = centerY - level.start.y * unitSize;

    fill(START_COLOR);
    noStroke();
    textSize(10 * scale);
    textAlign(CENTER, TOP);
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = START_COLOR;
    text('START', startX, startY + 15 * scale);
    textSize(8 * scale);
    fill('#00aa00');
    text(`(${level.start.x}, ${level.start.y})`, startX, startY + 25 * scale);
    drawingContext.shadowBlur = 0;

    const metaX = centerX + level.meta.x * unitSize;
    const metaY = centerY - level.meta.y * unitSize;
    const toleranceSize = level.tolerance * unitSize;

    fill('rgba(255, 0, 255, 0.1)');
    noStroke();
    ellipse(metaX, metaY, toleranceSize * 2, toleranceSize * 2);

    const portalPulse = sin(frameCount * 0.08) * 5 * scale;

    stroke(META_COLOR);
    strokeWeight(3);
    drawingContext.shadowColor = META_COLOR;
    drawingContext.shadowBlur = 15 + portalPulse;
    noFill();

    ellipse(metaX, metaY, (30 * scale) + portalPulse, (40 * scale) + portalPulse);
    strokeWeight(2);
    ellipse(metaX, metaY, (18 * scale) + portalPulse * 0.5, (25 * scale) + portalPulse * 0.5);

    fill(META_COLOR);
    noStroke();
    textSize(10 * scale);
    textAlign(CENTER, TOP);
    text('META', metaX, metaY + 25 * scale);
    textSize(8 * scale);
    fill('#aa00aa');
    text(`(${level.meta.x}, ${level.meta.y})`, metaX, metaY + 35 * scale);

    drawingContext.shadowBlur = 0;
}

// Znajdź precyzyjną krawędź dziedziny używając wyszukiwania binarnego
function findDomainEdge(formula, paramValue, validX, invalidX) {
    let v = validX;
    let inv = invalidX;
    for (let i = 0; i < 12; i++) { // 12 iteracji = wysoka precyzja do krawędzi nanometrów
        let mid = (v + inv) / 2;
        let y = GameEngine.evaluateAt(formula, mid, paramValue);
        if (y !== null && !isNaN(y) && y !== undefined && Math.abs(y) < 50) {
            v = mid;
        } else {
            inv = mid;
        }
    }
    return { x: v, y: GameEngine.evaluateAt(formula, v, paramValue) };
}

// Rysuj wszystkie funkcje (z obsluga przedzialow i parametrow)
function drawAllFunctions(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    if (GameEngine.hasIntervals()) {
        // Rysuj funkcje dla kazdego przedzialu
        for (let i = 0; i < level.intervals.length; i++) {
            const interval = level.intervals[i];
            const formula = GameEngine.formulas[i];
            if (!formula || formula.trim() === '') continue;

            if (GameEngine.hasParameter()) {
                // Rysuj dla kazdej wartosci parametru
                for (let j = 0; j < GameEngine.parameterValues.length; j++) {
                    const paramValue = GameEngine.parameterValues[j];
                    const isMain = j === GameEngine.activeParameterIndex;
                    const color = isMain ? interval.color : adjustAlpha(PARAMETER_COLORS[j], 0.5);
                    drawFunctionInInterval(centerX, centerY, formula, interval, paramValue, color, isMain ? 3 : 2);
                }
            } else {
                drawFunctionInInterval(centerX, centerY, formula, interval, 0, interval.color, 3);
            }
        }
    } else {
        // Pojedyncza funkcja
        const formula = GameEngine.currentFormula;
        if (!formula || formula.trim() === '') return;

        if (GameEngine.hasParameter()) {
            // Rysuj dla kazdej wartosci parametru
            for (let j = 0; j < GameEngine.parameterValues.length; j++) {
                const paramValue = GameEngine.parameterValues[j];
                const isMain = j === GameEngine.activeParameterIndex;
                const color = PARAMETER_COLORS[j % PARAMETER_COLORS.length];
                drawSingleFunction(centerX, centerY, formula, paramValue, color, isMain ? 3 : 2, isMain ? 1 : 0.6);
            }
        } else {
            drawSingleFunction(centerX, centerY, formula, 0, FUNCTION_COLOR, 3, 1);
        }
    }
}

// Rysuj funkcje w przedziale
function drawFunctionInInterval(centerX, centerY, formula, interval, paramValue, color, weight) {
    const unitSize = getUnitSize();
    const level = GameEngine.getCurrentLevel();
    const viewRange = level && level.viewRange ? level.viewRange : DEFAULT_VIEW_RANGE;

    stroke(color);
    strokeWeight(weight);
    noFill();

    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = color;

    const step = 0.02;
    const minX = Math.max(interval.min, viewRange.xMin - 1);
    const maxX = Math.min(interval.max, viewRange.xMax + 1);

    beginShape();
    let prevValid = false;

    for (let x = minX; x <= maxX; x += step) {
        const y = GameEngine.evaluateAt(formula, x, paramValue);
        const isValid = y !== null && !isNaN(y) && y !== undefined && Math.abs(y) < 50;

        if (isValid) {
            const px = centerX + x * unitSize;
            const py = centerY - y * unitSize;

            if (prevValid) {
                vertex(px, py);
            } else {
                endShape();
                beginShape();

                // Teleportowaliśmy się z nicości, poszukaj idealnego początku dziedziny do narysowania 1. punktu!
                const edge = findDomainEdge(formula, paramValue, x, x - step);
                if (edge.y !== null && !isNaN(edge.y) && edge.y !== undefined && Math.abs(edge.y) < 50) {
                    vertex(centerX + edge.x * unitSize, centerY - edge.y * unitSize);
                }

                vertex(px, py);
            }
            prevValid = true;
        } else {
            if (prevValid) {
                // Wpadliśmy w nicość, odszukajmy idealny ostatni punkt urwiska i zamknijmy linie do końca lądu!
                const edge = findDomainEdge(formula, paramValue, x - step, x);
                if (edge.y !== null && !isNaN(edge.y) && edge.y !== undefined && Math.abs(edge.y) < 50) {
                    vertex(centerX + edge.x * unitSize, centerY - edge.y * unitSize);
                }
                endShape();
                beginShape();
            }
            prevValid = false;
        }
    }
    endShape();

    drawingContext.shadowBlur = 0;
}

// Rysuj pojedyncza funkcje
function drawSingleFunction(centerX, centerY, formula, paramValue, color, weight, alpha) {
    const unitSize = getUnitSize();
    const level = GameEngine.getCurrentLevel();
    const viewRange = level && level.viewRange ? level.viewRange : DEFAULT_VIEW_RANGE;

    const c = color.startsWith('#') ? hexToRgba(color, alpha) : color;

    stroke(c);
    strokeWeight(weight);
    noFill();

    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = color;

    const minX = viewRange.xMin - 1;
    const maxX = viewRange.xMax + 1;
    const step = 0.02;

    const allowDomainGaps = level && level.allowDomainGaps;
    // Próg skoku: gdy allowDomainGaps, skok Δy > 1 traktujemy jak nieciągłość
    // (floating-point może nie trafić dokładnie w punkt NaN, ale skok będzie widoczny)
    const jumpThreshold = allowDomainGaps ? 1.0 : Infinity;

    beginShape();
    let prevValid = false;
    let prevY = null;

    for (let x = minX; x <= maxX; x += step) {
        const y = GameEngine.evaluateAt(formula, x, paramValue);
        const isValid = y !== null && !isNaN(y) && y !== undefined && Math.abs(y) < 50;
        const isJump = isValid && prevValid && Math.abs(y - prevY) > jumpThreshold;

        if (isValid && !isJump) {
            const px = centerX + x * unitSize;
            const py = centerY - y * unitSize;

            if (prevValid) {
                vertex(px, py);
            } else {
                endShape();
                beginShape();

                const edge = findDomainEdge(formula, paramValue, x, x - step);
                if (edge.y !== null && !isNaN(edge.y) && edge.y !== undefined && Math.abs(edge.y) < 50) {
                    vertex(centerX + edge.x * unitSize, centerY - edge.y * unitSize);
                }

                vertex(px, py);
            }
            prevValid = true;
            prevY = y;
        } else {
            if (prevValid) {
                if (!isJump) {
                    // Właściwy koniec dziedziny — znajdź dokładną krawędź
                    const edge = findDomainEdge(formula, paramValue, x - step, x);
                    if (edge.y !== null && !isNaN(edge.y) && edge.y !== undefined && Math.abs(edge.y) < 50) {
                        vertex(centerX + edge.x * unitSize, centerY - edge.y * unitSize);
                    }
                }
                endShape();
                beginShape();
            }
            if (isJump) {
                // Skok nieciągłości — zacznij nowy kawałek od tego punktu
                const px = centerX + x * unitSize;
                const py = centerY - y * unitSize;
                vertex(px, py);
                prevValid = true;
                prevY = y;
            } else {
                prevValid = false;
                prevY = null;
            }
        }
    }
    endShape();

    drawingContext.shadowBlur = 0;
}

// Pomocnicze funkcje kolorow
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustAlpha(color, alpha) {
    if (color.startsWith('#')) {
        return hexToRgba(color, alpha);
    }
    return color;
}

// Patyczak stojacy na platformie
function drawStickmanOnPlatform(centerX, centerY) {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const unitSize = getUnitSize();
    const scale = getElementScale();

    const px = centerX + level.start.x * unitSize;
    const py = centerY - level.start.y * unitSize;

    // Jesli mamy parametry, rysuj wiele ludzikow obok siebie
    if (GameEngine.hasParameter()) {
        const count = GameEngine.parameterValues.length;
        const spacing = 20 * scale;
        const startOffset = -((count - 1) * spacing) / 2;

        for (let i = 0; i < count; i++) {
            const offsetX = startOffset + i * spacing;
            const isMain = i === GameEngine.activeParameterIndex;
            const color = PARAMETER_COLORS[i % PARAMETER_COLORS.length];
            // Przesuniemy rysowanie w górę o 12 jednostek scale, żeby stykał się stopami
            drawSingleStickman(px + offsetX, py - 12 * scale, 0, color, isMain, isMain ? 1 : 0.5, scale);
        }
    } else {
        drawSingleStickman(px, py - 12 * scale, 0, '#00ffff', true, 1, scale);
    }
}

// Rysuj wszystkich ludzikow podczas symulacji
function drawAllStickmen(centerX, centerY) {
    const unitSize = getUnitSize();
    const scale = getElementScale();

    for (const stickman of GameEngine.stickmen) {
        if (!stickman.active && !stickman.finished) continue;
        if (stickman.y === null || stickman.y === undefined || isNaN(stickman.y)) continue;

        const px = centerX + stickman.x * unitSize;
        const py = centerY - stickman.y * unitSize;
        const alpha = stickman.finished ? 0.5 : 1;

        let color = stickman.color;
        if ((GameEngine.state === GameState.FALLING || GameEngine.state === GameState.CRASHING) && stickman.isMain) {
            color = '#ff4444';
        } else if (GameEngine.state === GameState.WON && stickman.isMain) {
            color = '#00ff00';
        }

        drawSingleStickman(px, py - 12 * scale, stickman.angle, color, stickman.isMain, alpha, scale);
    }
}

// Rysuj pojedynczego ludzika
function drawSingleStickman(px, py, angle, color, isMain, alpha, scale = 1) {
    push();
    translate(px, py);
    rotate(-angle);

    const c = hexToRgba(color, alpha);
    const s = scale; // Skala dla elementow ludzika

    stroke(c);
    strokeWeight(isMain ? 3 : 2);
    fill(c);

    if (isMain) {
        drawingContext.shadowBlur = 15;
        drawingContext.shadowColor = color;
    }

    // Glowa
    circle(0, -22 * s, (isMain ? 12 : 10) * s);
    // Cialo
    line(0, -16 * s, 0, 0);
    // Nogi
    const legAnim = GameEngine.state === GameState.SIMULATING ? sin(frameCount * 0.5) * 0.3 : 0;
    line(0, 0, (-6 + sin(legAnim) * 3) * s, 12 * s);
    line(0, 0, (6 - sin(legAnim) * 3) * s, 12 * s);
    // Rece
    const armWave = sin(frameCount * 0.05) * 2 * s;
    line(0, -10 * s, -10 * s, -6 * s + armWave);
    line(0, -10 * s, 10 * s, -6 * s - armWave);

    // Korona dla glownego ludzika
    if (isMain && GameEngine.hasParameter()) {
        noFill();
        stroke(color);
        strokeWeight(2);
        // Mala korona nad glowa
        line(-5 * s, -32 * s, -5 * s, -28 * s);
        line(-5 * s, -32 * s, 0, -30 * s);
        line(0, -32 * s, 0, -28 * s);
        line(0, -32 * s, 5 * s, -30 * s);
        line(5 * s, -32 * s, 5 * s, -28 * s);
    }

    drawingContext.shadowBlur = 0;
    pop();
}

function onFormulaChange(formulas, activeIndex) {
    currentFormulas = formulas;
}

function togglePlay() {
    if (GameEngine.state === GameState.PAUSED) {
        GameEngine.resumeSimulation();
        setUIState('simulating');
    } else if (GameEngine.state === GameState.EDITING) {
        if (GameEngine.startSimulation()) {
            setUIState('simulating');
        }
    }
}

function pauseSimulation() {
    GameEngine.pauseSimulation();
    setUIState('paused');
}

function retryLevelKeepFormulas() {
    hideLoseScreen();
    GameEngine.resetSimulationKeepFormulas();
    updatePickupCounter();
    setUIState('editing');
}

function retryLevel() {
    retryLevelKeepFormulas();
}

function setUIState(state) {
    if (state === 'editing') {
        Keyboard.setDisabled(false);
        playBtn.disabled = false;
        stopBtn.disabled = true;
        restartBtn.disabled = true;
    } else if (state === 'simulating') {
        Keyboard.setDisabled(true);
        playBtn.disabled = true;
        stopBtn.disabled = false;
        restartBtn.disabled = true;
    } else if (state === 'paused') {
        Keyboard.setDisabled(true);
        playBtn.disabled = false;
        stopBtn.disabled = true;
        restartBtn.disabled = false;
    }
}

function updatePickupCounter() {
    const level = GameEngine.getCurrentLevel();
    if (!level) return;

    const collected = GameEngine.pickupsCollected.filter(c => c).length;
    collectedCount.textContent = collected;
    totalCount.textContent = level.pickups.length;
}

// Zamienia liczbę gwiazdek (1, 1.5, 2, 2.5, 3) na ciąg znaków
function starsText(n) {
    const full = Math.floor(n);
    const half = (n % 1) >= 0.5;
    const empty = 3 - full - (half ? 1 : 0);
    return '\u2605'.repeat(full) + (half ? '\u00BD' : '') + '\u2606'.repeat(empty);
}

function showWinScreen() {
    winScreen.classList.remove('hidden');

    if (!GameEngine.hasMoreLevels()) {
        nextLevelBtn.textContent = 'BACK TO MENU';
    } else {
        nextLevelBtn.textContent = 'NEXT >>';
    }

    const score = GameEngine.lastScore;
    const scoreDisplay = document.getElementById('score-display');

    if (score) {
        scoreDisplay.classList.remove('hidden');

        document.getElementById('score-time-stars').textContent   = starsText(score.timeStars);
        document.getElementById('score-time-val').textContent     = score.timePoints + ' (' + score.T + 's)';

        document.getElementById('score-acc-stars').textContent    = starsText(score.accStars);
        document.getElementById('score-acc-val').textContent      = score.accPoints;

        document.getElementById('score-formula-stars').textContent = starsText(score.formulaStars);
        document.getElementById('score-formula-val').textContent   = score.formulaPoints + ' (' + score.L + ' chr.)';

        document.getElementById('score-total-stars').textContent  = starsText(score.totalStars);
        document.getElementById('score-total-pts').textContent    = score.totalPoints + ' pts';
    } else {
        scoreDisplay.classList.add('hidden');
    }
}

function hideWinScreen() {
    winScreen.classList.add('hidden');
}

function closeWinScreenAndRestart() {
    hideWinScreen();
    retryLevelKeepFormulas();
}

function showLoseScreen() {
    document.getElementById('lose-reason').textContent = GameEngine.loseReason;
    loseScreen.classList.remove('hidden');
}

function hideLoseScreen() {
    loseScreen.classList.add('hidden');
}

function goToNextLevel() {
    hideWinScreen();
    if (GameEngine.hasMoreLevels()) {
        GameEngine.nextLevel();
        Keyboard.clear();
        Keyboard.setupForLevel(GameEngine.getCurrentLevel());
        Keyboard.setAllowedKeys(GameEngine.getCurrentLevel().allowedKeys);
        updateLevelDisplay();
        updatePickupCounter();
        setUIState('editing');
    } else {
        showMainMenu();
    }
}

function updateLevelDisplay() {
    levelNumberDisplay.textContent = GameEngine.getLevelNumber();
}

function renderLevelList() {
    // Statystyki globalne
    const statsEl = document.getElementById('menu-stats');
    if (statsEl) {
        const completed = GameEngine.completedLevels.size;
        const total = LEVELS.length;
        const pts = GameEngine.getTotalPoints();
        statsEl.innerHTML = `
            <span><span class="stat-label">COMPLETED</span><span class="stat-value">${completed} / ${total}</span></span>
            <span><span class="stat-label">POINTS</span><span class="stat-value">${pts.toLocaleString()} pts</span></span>
        `;
    }

    const levelList = document.getElementById('level-list');
    levelList.innerHTML = '';

    for (let i = 0; i < LEVELS.length; i++) {
        const level = LEVELS[i];
        const isCompleted = GameEngine.isLevelCompleted(i);

        // Dodaj ikony dla specjalnych typow poziomow
        let badges = '';
        if (level.intervals && level.intervals.length > 0) {
            badges += '<span class="level-badge interval-badge">INTERVALS</span>';
        }
        if (level.parameter) {
            badges += '<span class="level-badge param-badge">PARAMETER</span>';
        }
        if (level.hasBlockade) {
            badges += '<span class="level-badge blockade-badge" style="background: rgba(255, 170, 0, 0.2); color: #ffaa00; border: 1px solid #ffaa00;">GEOMETRY</span>';
        }

        const card = document.createElement('div');
        card.className = 'level-card' + (isCompleted ? ' completed' : '');
        card.onclick = () => startLevel(i);

        const pts = GameEngine.levelScores[i];
        const ptsStr = pts !== undefined ? `<span style="color:#555;font-size:0.75rem;margin-left:6px">${pts} pts</span>` : '';
        card.innerHTML = `
            <div class="level-number">${String(i + 1).padStart(2, '0')}</div>
            <div class="level-info">
                <div class="level-name">${level.name || ''}${ptsStr}</div>
                <div class="level-badges">${badges}</div>
            </div>
            <div class="level-status">${isCompleted ? '\u2713' : '\u25B6'}</div>
        `;

        levelList.appendChild(card);
    }
}

function startLevel(levelIndex) {
    try {
        GameEngine.setLevel(levelIndex);
        const level = GameEngine.getCurrentLevel();

        Keyboard.clear();
        Keyboard.setupForLevel(level);
        Keyboard.setAllowedKeys(level.allowedKeys);

        updateLevelDisplay();
        updatePickupCounter();
        setUIState('editing');

        mainMenu.classList.add('hidden');
        gameContainer.classList.remove('hidden');
        isInGame = true;

        setTimeout(() => {
            const canvasSize = calculateCanvasSize();
            resizeCanvas(canvasSize.width, canvasSize.height);
        }, 50);
    } catch (e) {
        alert("CRITICAL GAME ERROR: " + e.message + "\n\nCopy this error from the console and paste it in the chat.");
        console.error("DEBUG:", e);
    }
}

function showMainMenu() {
    renderLevelList();
    gameContainer.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    isInGame = false;
    hideWinScreen();
    hideLoseScreen();
}

function windowResized() {
    if (isInGame) {
        const canvasSize = calculateCanvasSize();
        resizeCanvas(canvasSize.width, canvasSize.height);
    }
}
