// Klawiatura ekranowa dla gry Interpolate - z obsluga przedzialow i parametrow

const Keyboard = {
    // Rzad 1: liczby
    row1: [
        { key: '1', label: '1' },
        { key: '2', label: '2' },
        { key: '3', label: '3' },
        { key: '4', label: '4' },
        { key: '5', label: '5' },
        { key: '6', label: '6' },
        { key: '7', label: '7' },
        { key: '8', label: '8' },
        { key: '9', label: '9' },
        { key: '0', label: '0' },
        { key: '.', label: '.' }
    ],

    // Rzad 2: operatory i funkcje
    row2: [
        { key: 'x', label: 'x', type: 'variable' },
        { key: 'a', label: 'a', type: 'parameter' },  // Parametr
        { key: '+', label: '+' },
        { key: '-', label: '-' },
        { key: '*', label: '\u00D7' },
        { key: '/', label: '/' },
        { key: '^', label: '^' },
        { key: '(', label: '(' },
        { key: ')', label: ')' },
        { key: 'sin', label: 'sin', insert: 'sin(' },
        { key: 'cos', label: 'cos', insert: 'cos(' },
        { key: 'abs', label: 'abs', insert: 'abs(' },
        { key: 'ln', label: 'ln', insert: 'ln(' },
        { key: 'pi', label: 'π', insert: 'pi' },
        { key: 'DEL', label: '\u232B', action: 'delete' },
        { key: 'CLR', label: 'C', action: 'clear' }
    ],

    container: null,
    formulaElements: [],      // Tablica elementow formul DOM
    activeFormulaIndex: 0,    // Ktora formula jest aktywna (0: single f(x) lub pierwszy przedzial. Ostatnia: blokada)
    formulas: [''],           // Tablica formul. Jesli ma blokade, zawsze bedzie miec o jedna wiecej
    cursorPositions: [0],     // Pozycje kursorow dla kazdej formuly
    allowedKeys: [],
    onFormulaChange: null,
    hasIntervals: false,
    hasParameter: false,
    hasBlockade: false,

    init(containerId, formulaTextId, onFormulaChange) {
        this.container = document.getElementById(containerId);
        this.onFormulaChange = onFormulaChange;
        this.render();
    },

    // Skonfiguruj dla danego poziomu
    setupForLevel(level) {
        this.hasIntervals = level.intervals && level.intervals.length > 0;
        this.hasParameter = level.parameter !== undefined;
        this.hasBlockade = level.hasBlockade === true;

        const singleContainer = document.getElementById('single-formula-container');
        const intervalContainer = document.getElementById('interval-formulas-container');
        const paramContainer = document.getElementById('parameter-container');
        const blockadeContainer = document.getElementById('blockade-container');

        if (this.hasIntervals) {
            // Ukryj pojedyncza formule, pokaz przedzialy
            singleContainer.classList.add('hidden');
            intervalContainer.classList.remove('hidden');

            // Wygeneruj pola dla przedzialow
            intervalContainer.innerHTML = '';
            this.formulas = [];
            this.cursorPositions = [];
            this.formulaElements = [];

            for (let i = 0; i < level.intervals.length; i++) {
                const interval = level.intervals[i];
                this.formulas.push('');
                this.cursorPositions.push(0);

                const div = document.createElement('div');
                div.className = 'formula-display interval-formula' + (i === 0 ? ' active' : '');
                div.dataset.index = i;
                div.style.borderLeftColor = interval.color;
                div.innerHTML = `
                    <div class="interval-label" style="color: ${interval.color}">${interval.label}</div>
                    <div class="formula-content">
                        <span class="formula-label">f(x) = </span>
                        <span class="formula-text"></span>
                    </div>
                `;

                // Dodaj handler klikniecia z pozycjonowaniem kursora
                div.addEventListener('click', (e) => this.handleFormulaClick(e, i));
                intervalContainer.appendChild(div);
                this.formulaElements.push(div);
            }

            this.activeFormulaIndex = 0;
        } else {
            // Pokaz pojedyncza formule
            singleContainer.classList.remove('hidden');
            intervalContainer.classList.add('hidden');

            this.formulas = [''];
            this.cursorPositions = [0];
            this.formulaElements = [singleContainer.querySelector('.formula-display')];
            this.activeFormulaIndex = 0;

            // Setup click handler dla single formula
            const singleFormula = singleContainer.querySelector('.formula-display');
            singleFormula.onclick = (e) => this.handleFormulaClick(e, 0);
        }

        if (this.hasParameter) {
            paramContainer.classList.remove('hidden');
            document.getElementById('param-name').textContent = level.parameter.name;

            // Wygeneruj wartosci parametru
            const valuesContainer = document.getElementById('parameter-values');
            valuesContainer.innerHTML = '';

            for (let i = 0; i < level.parameter.values.length; i++) {
                const value = level.parameter.values[i];
                const isMain = i === level.parameter.mainIndex;
                const color = PARAMETER_COLORS[i % PARAMETER_COLORS.length];

                const btn = document.createElement('div');
                btn.className = 'param-value' + (isMain ? ' main' : '');
                btn.style.borderColor = color;
                btn.style.color = color;
                btn.innerHTML = `
                    <span class="param-value-text">${level.parameter.name} = ${value}</span>
                    ${isMain ? '<span class="main-badge">MAIN</span>' : ''}
                `;
                btn.dataset.index = i;

                valuesContainer.appendChild(btn);
            }
        } else {
            paramContainer.classList.add('hidden');
        }

        // --- Obsluga blokady (Geometria analityczna) ---
        if (this.hasBlockade) {
            blockadeContainer.classList.remove('hidden');
            const blockadeFormIndex = this.formulas.length; // Doczepiamy blokade jako ostatnia do tablicy
            this.formulas.push('');
            this.cursorPositions.push(0);

            const bDisplay = blockadeContainer.querySelector('.formula-display');
            bDisplay.dataset.index = blockadeFormIndex;
            bDisplay.onclick = (e) => this.handleFormulaClick(e, blockadeFormIndex);
            this.formulaElements.push(bDisplay);

            // Dynamiczny label — okrąg vs zwykła blokada
            const label = bDisplay.querySelector('.formula-label');
            if (label) {
                label.textContent = level.blockadeType === 'circle' ? 'Blokada y² = ' : 'Blokada y = ';
            }
        } else {
            blockadeContainer.classList.add('hidden');
        }

        this.updateAllDisplays();
    },

    // Ustaw aktywna formule (dla przedzialow)
    setActiveFormula(index) {
        if (index < 0 || index >= this.formulas.length) return;

        // Zdejmij klase active z poprzedniej
        if (this.formulaElements[this.activeFormulaIndex]) {
            this.formulaElements[this.activeFormulaIndex].classList.remove('active');
        }

        this.activeFormulaIndex = index;

        // Dodaj klase active do nowej
        if (this.formulaElements[this.activeFormulaIndex]) {
            this.formulaElements[this.activeFormulaIndex].classList.add('active');
        }

        this.updateAllDisplays();
    },

    // Obsluga klikniecia w formule (do pozycjonowania kursora)
    handleFormulaClick(e, index) {
        if (this.formulaElements[index].classList.contains('disabled')) return;

        this.setActiveFormula(index);

        const textSpan = this.formulaElements[index].querySelector('.formula-text');
        if (!textSpan) return;

        const rect = textSpan.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const charWidth = 10;
        let pos = Math.round(clickX / charWidth);
        pos = Math.max(0, Math.min(pos, this.formulas[index].length));

        this.cursorPositions[index] = pos;
        this.updateAllDisplays();
    },

    setAllowedKeys(allowedKeys) {
        this.allowedKeys = [...allowedKeys, 'DEL', 'CLR', '.'];
        this.updateKeyStates();
    },

    render() {
        this.container.innerHTML = '';

        // Rzad 1 - liczby
        const row1Div = document.createElement('div');
        row1Div.className = 'keyboard-row';
        for (const keyData of this.row1) {
            row1Div.appendChild(this.createButton(keyData));
        }
        this.container.appendChild(row1Div);

        // Rzad 2 - operatory
        const row2Div = document.createElement('div');
        row2Div.className = 'keyboard-row';
        for (const keyData of this.row2) {
            row2Div.appendChild(this.createButton(keyData));
        }
        this.container.appendChild(row2Div);
    },

    createButton(keyData) {
        const btn = document.createElement('button');
        btn.className = 'key-btn';
        btn.textContent = keyData.label;
        btn.dataset.key = keyData.key;

        if (keyData.type === 'variable') {
            btn.classList.add('variable');
        }
        if (keyData.type === 'parameter') {
            btn.classList.add('parameter');
        }
        if (keyData.action === 'delete') {
            btn.classList.add('delete');
        }
        if (keyData.action === 'clear') {
            btn.classList.add('clear');
        }
        if (keyData.key === 'sin' || keyData.key === 'cos' || keyData.key === 'abs' || keyData.key === 'pi') {
            btn.classList.add('function');
        }

        btn.addEventListener('click', () => this.handleKeyPress(keyData));
        return btn;
    },

    updateKeyStates() {
        const buttons = this.container.querySelectorAll('.key-btn');
        for (const btn of buttons) {
            const key = btn.dataset.key;
            const isAllowed = this.allowedKeys.includes(key);
            btn.disabled = !isAllowed;
        }
    },

    handleKeyPress(keyData) {
        const idx = this.activeFormulaIndex;

        if (keyData.action === 'delete') {
            if (this.cursorPositions[idx] > 0) {
                this.formulas[idx] =
                    this.formulas[idx].slice(0, this.cursorPositions[idx] - 1) +
                    this.formulas[idx].slice(this.cursorPositions[idx]);
                this.cursorPositions[idx]--;
            }
        } else if (keyData.action === 'clear') {
            this.formulas[idx] = '';
            this.cursorPositions[idx] = 0;
        } else {
            const toInsert = keyData.insert || keyData.key;
            this.formulas[idx] =
                this.formulas[idx].slice(0, this.cursorPositions[idx]) +
                toInsert +
                this.formulas[idx].slice(this.cursorPositions[idx]);
            this.cursorPositions[idx] += toInsert.length;
        }

        this.updateAllDisplays();
        this.notifyChange();
    },

    updateAllDisplays() {
        for (let i = 0; i < this.formulaElements.length; i++) {
            this.updateDisplay(i);
        }
    },

    updateDisplay(index) {
        const element = this.formulaElements[index];
        if (!element) return;

        const textSpan = element.querySelector('.formula-text');
        if (!textSpan) return;

        const formula = this.formulas[index] || '';
        const cursorPos = this.cursorPositions[index] || 0;
        const isActive = index === this.activeFormulaIndex;

        const before = formula.slice(0, cursorPos);
        const after = formula.slice(cursorPos);

        textSpan.innerHTML = '';

        if (before) {
            const beforeSpan = document.createElement('span');
            beforeSpan.textContent = before;
            textSpan.appendChild(beforeSpan);
        }

        if (isActive) {
            const cursorSpan = document.createElement('span');
            cursorSpan.className = 'cursor-line';
            cursorSpan.textContent = '|';
            textSpan.appendChild(cursorSpan);
        }

        if (after) {
            const afterSpan = document.createElement('span');
            afterSpan.textContent = after;
            textSpan.appendChild(afterSpan);
        }
    },

    notifyChange() {
        // Obliczmy sobie indeks zarezerwowany pod ewentualną blokadę (ostatni)
        let fCount = this.hasIntervals ? this.formulas.length - (this.hasBlockade ? 1 : 0) : 1;

        // Aktualizuj silnik gry (funkcja ruchu patyczaka)
        if (this.hasIntervals) {
            for (let i = 0; i < fCount; i++) {
                GameEngine.setFormula(i, this.formulas[i]);
            }
        } else {
            GameEngine.setSingleFormula(this.formulas[0]);
        }

        // Aktualizuj logikę blokady
        if (this.hasBlockade) {
            const blockadeIndex = this.formulas.length - 1;
            GameEngine.setBlockadeFormula(this.formulas[blockadeIndex]);
        }

        // Wywolaj callback
        if (this.onFormulaChange) {
            this.onFormulaChange(this.formulas, this.activeFormulaIndex);
        }
    },

    clear() {
        for (let i = 0; i < this.formulas.length; i++) {
            this.formulas[i] = '';
            this.cursorPositions[i] = 0;
        }
        this.activeFormulaIndex = 0;
        this.updateAllDisplays();
    },

    setFormula(formula) {
        this.formulas[this.activeFormulaIndex] = formula;
        this.cursorPositions[this.activeFormulaIndex] = formula.length;
        this.updateAllDisplays();
    },

    getFormulas() {
        return this.formulas;
    },

    getActiveFormula() {
        return this.formulas[this.activeFormulaIndex];
    },

    setDisabled(disabled) {
        const formulaDisplays = document.querySelectorAll('.formula-display');
        const keyboardContainer = document.getElementById('keyboard-container');

        for (const fd of formulaDisplays) {
            if (disabled) {
                fd.classList.add('disabled');
            } else {
                fd.classList.remove('disabled');
            }
        }

        if (disabled) {
            keyboardContainer.classList.add('disabled');
        } else {
            keyboardContainer.classList.remove('disabled');
        }
    }
};
