(() => {
    const storageKey = 'matikaplus-card-game-v1';
    const sessionKey = 'matikaplus-card-game-session';
    const seasons = {
        jar: {
            label: 'Jar',
            images: ['jar 1.jpg', 'jar 2.jpg', 'jar 3.jpg', 'jar 4.jpg', 'jar 5.jpg']
        },
        leto: {
            label: 'Leto',
            images: ['leto 1.jpg', 'leto 2.jpg', 'leto 3.jpg', 'leto 4.jpg', 'leto 5.jpg']
        },
        'jeseň': {
            label: 'Jeseň',
            images: ['jeseň 1.jpg', 'jeseň 2.jpg', 'jeseň 3.jpg', 'jeseň 4.jpg', 'jeseň 5.jpg']
        },
        zima: {
            label: 'Zima',
            images: ['Zima 1.jpg', 'Zima 2.jpg', 'Zima 3.jpg', 'Zima 4.jpg', 'Zima 5.jpg']
        }

    };
    const onePointForSomeone = '1-someone';
    const pointOptions = [-2, -1, 2, 3, 1, onePointForSomeone];
    const answerFormatLabels = {
        decimal: 'Desatinné číslo',
        binary: 'Binárne číslo',
        fraction: 'Zlomok',
        mixedFraction: 'Zmiešané číslo',
        improperFraction: 'Nepravý zlomok',
        percent: 'Percentá'
    };
    const defaultState = {
        rows: 4,
        columns: 4,
        theme: 'jar',
        currentGameName: '',
        questions: Array.from({ length: 16 }, () => ({
            expression: '',
            answer: '',
            answerFormat: 'decimal'
        })),
        players: [],
        imagePoints: Object.fromEntries(Object.keys(seasons).map((season) => [season, [1, 1, 1, 1, 1]])),
        customThemes: [],
        savedTemplates: [],
        played: [],
        inProgressGames: []
    };
    const elements = {
        open: document.getElementById('card-game-open'),
        setup: document.getElementById('card-game-setup'),
        close: document.getElementById('card-game-close'),
        rows: document.getElementById('game-rows'),
        columns: document.getElementById('game-columns'),
        questionGrid: document.getElementById('question-grid'),
        answerFormat: document.getElementById('answer-format'),
        templateForm: document.getElementById('template-form'),
        templateName: document.getElementById('template-name'),
        templateNameError: document.getElementById('template-name-error'),
        savedTemplates: document.getElementById('saved-templates'),
        deleteTemplate: document.getElementById('delete-template'),
        newTemplate: document.getElementById('new-template'),
        playerForm: document.getElementById('player-form'),
        playerName: document.getElementById('player-name'),
        playerList: document.getElementById('player-list'),
        noPlayersHint: document.getElementById('no-players-hint'),
        theme: document.getElementById('game-theme'),
        deleteTheme: document.getElementById('delete-theme'),
        themeImageList: document.getElementById('theme-image-list'),
        customThemeForm: document.getElementById('custom-theme-form'),
        customThemeName: document.getElementById('custom-theme-name'),
        customThemeImages: document.getElementById('custom-theme-images'),
        status: document.getElementById('game-status'),
        inProgressGames: document.getElementById('in-progress-games'),
        inProgressGamesList: document.getElementById('in-progress-games-list'),
        saveGameDetailsDialog: document.getElementById('save-game-details-dialog'),
        saveGameDetailsForm: document.getElementById('save-game-details-form'),
        saveGameTeacher: document.getElementById('save-game-teacher'),
        saveGameInfo: document.getElementById('save-game-info'),
        undo: document.getElementById('undo-game-step'),
        start: document.getElementById('start-card-game'),
        play: document.getElementById('card-game-play'),
        playGrid: document.getElementById('play-grid'),
        playGameTitle: document.getElementById('play-game-title'),
        scorePanel: document.getElementById('score-panel'),
        scoreboard: document.getElementById('play-scoreboard'),
        awardInstruction: document.getElementById('score-award-instruction'),
        playThemePoints: document.getElementById('play-theme-points')
    };

    let state = loadState();
    let focusedExpression = null;
    let gameDeck = [];
    let pendingCardIndex = null;
    let gameView = 'closed';
    let activeGameId = null;
    let activeGameStartedAt = null;
    let activeGameCompleted = false;
    let activeGameTeacherName = '';
    let activeGameInfo = '';
    let saveDetailsFormGameId = null;
    let undoHistory = [];

    function restoreGameSession() {
        try {
            const saved = sessionStorage.getItem(sessionKey);
            if (!saved) return;
            const session = JSON.parse(saved);
            if (!session || !session.state || !Array.isArray(session.state.questions)
                || !Array.isArray(session.state.players) || !Array.isArray(session.gameDeck)) {
                throw new Error('Neplatné údaje hry.');
            }
            const {
                rows, columns, theme, currentGameName, questions, players, imagePoints, played, undoHistory: savedUndoHistory
            } = session.state;
            if (![4, 5, 6].includes(rows) || ![4, 5, 6].includes(columns)
                || questions.length !== rows * columns || !imagePoints
                || !(theme in imagePoints) || !Array.isArray(played)
                || !['closed', 'setup', 'play'].includes(session.view)
                || (session.view === 'play' && session.gameDeck.length !== questions.length)) {
                throw new Error('Neplatné údaje hry.');
            }
            Object.assign(state, {
                rows,
                columns,
                theme,
                currentGameName: currentGameName || '',
                questions,
                players: uppercasePlayerNames(players),
                imagePoints,
                played
            });
            gameDeck = session.gameDeck;
            pendingCardIndex = session.pendingCardIndex;
            gameView = session.view;
            activeGameId = typeof session.activeGameId === 'string' ? session.activeGameId : null;
            activeGameStartedAt = typeof session.activeGameStartedAt === 'string'
                ? session.activeGameStartedAt
                : null;
            activeGameCompleted = session.activeGameCompleted === true;
            const savedActiveGame = state.inProgressGames.find((game) => game.id === activeGameId);
            activeGameTeacherName = typeof session.activeGameTeacherName === 'string'
                ? session.activeGameTeacherName
                : savedActiveGame && typeof savedActiveGame.teacherName === 'string' ? savedActiveGame.teacherName : '';
            activeGameInfo = typeof session.activeGameInfo === 'string'
                ? session.activeGameInfo
                : savedActiveGame && typeof savedActiveGame.info === 'string' ? savedActiveGame.info : '';
            undoHistory = Array.isArray(savedUndoHistory) ? savedUndoHistory : [];
            if (gameView === 'play' && !activeGameId) {
                beginInProgressGame();
            }
        } catch {
            elements.status.textContent = 'Rozpracovanú hru sa nepodarilo obnoviť. Môžete začať novú hru.';
            elements.status.classList.add('is-error');
        }
    }

    function saveGameSession() {
        const { rows, columns, theme, currentGameName, questions, players, imagePoints, played } = state;
        sessionStorage.setItem(sessionKey, JSON.stringify({
            state: { rows, columns, theme, currentGameName, questions, players, imagePoints, played, undoHistory },
            gameDeck, pendingCardIndex, view: gameView, activeGameId, activeGameStartedAt, activeGameCompleted,
            activeGameTeacherName, activeGameInfo
        }));
    }

    function beginInProgressGame() {
        activeGameId = crypto.randomUUID();
        activeGameStartedAt = new Date().toISOString();
        activeGameCompleted = false;
        activeGameTeacherName = '';
        activeGameInfo = '';
    }

    function saveActiveGame() {
        if (!activeGameId || activeGameCompleted || gameView !== 'play') return;
        const game = {
            id: activeGameId,
            name: state.currentGameName || 'Hra',
            startedAt: activeGameStartedAt || new Date().toISOString(),
            teacherName: activeGameTeacherName,
            info: activeGameInfo,
            state: {
                rows: state.rows,
                columns: state.columns,
                theme: state.theme,
                currentGameName: state.currentGameName,
                questions: state.questions,
                players: state.players,
                imagePoints: state.imagePoints,
                played: state.played,
                undoHistory
            },
            gameDeck,
            pendingCardIndex,
            undoHistory
        };
        const index = state.inProgressGames.findIndex((saved) => saved.id === activeGameId);
        if (index < 0) state.inProgressGames.push(game);
        else state.inProgressGames[index] = game;
    }

    function hasDuplicateName(games, name, excludeId) {
        const normalized = name.trim().toLocaleLowerCase('sk');
        return games.some((game) => game.id !== excludeId
            && String(game.name).trim().toLocaleLowerCase('sk') === normalized);
    }

    function updateUndoButton() {
        elements.undo.disabled = undoHistory.length === 0;
    }

    function renderInProgressGames() {
        updateNameConflict();
        const games = state.inProgressGames
            .slice()
            .sort((first, second) => Date.parse(second.startedAt) - Date.parse(first.startedAt));
        elements.inProgressGames.hidden = games.length === 0;
        elements.inProgressGamesList.replaceChildren();
        games.forEach((game) => {
            const row = document.createElement('div');
            row.className = 'in-progress-game-row';
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'in-progress-game-item';
            button.dataset.resumeGame = game.id;
            const gameName = game.name || game.state.currentGameName || 'Hra';
            button.setAttribute('aria-label', `Pokračovať v hre ${gameName}, začatej ${new Date(game.startedAt).toLocaleString('sk-SK')}`);

            const title = document.createElement('span');
            title.className = 'in-progress-game-title';
            title.textContent = gameName;

            if (game.teacherName || game.info) {
                const details = document.createElement('span');
                details.className = 'in-progress-game-meta';
                details.textContent = [
                    game.teacherName ? `Učiteľ: ${game.teacherName}` : '',
                    game.info || ''
                ].filter(Boolean).join(' · ');
                button.setAttribute('aria-label', `Pokračovať v hre ${gameName}. ${details.textContent}. Začatá ${new Date(game.startedAt).toLocaleString('sk-SK')}`);
                button.append(title, details);
            } else {
                button.setAttribute('aria-label', `Pokračovať v hre ${gameName}, začatej ${new Date(game.startedAt).toLocaleString('sk-SK')}`);
                button.appendChild(title);
            }

            const time = document.createElement('time');
            time.className = 'in-progress-game-time';
            time.dateTime = game.startedAt;
            time.textContent = new Date(game.startedAt).toLocaleString('sk-SK');

            button.appendChild(time);
            const deleteButton = document.createElement('button');
            deleteButton.type = 'button';
            deleteButton.className = 'btn btn-outline-danger template-delete-button in-progress-game-delete-button';
            deleteButton.dataset.deleteGame = game.id;
            deleteButton.setAttribute('aria-label', 'Vymazať rozohranú hru');
            deleteButton.title = 'Vymazať rozohranú hru';
            const icon = document.createElement('span');
            icon.setAttribute('aria-hidden', 'true');
            icon.textContent = '🗑';
            deleteButton.appendChild(icon);

            row.append(button, deleteButton);
            elements.inProgressGamesList.appendChild(row);
        });
    }

    function returnToGameSetup() {
        gameView = 'setup';
        elements.setup.hidden = false;
        elements.open.setAttribute('aria-expanded', 'true');
        elements.play.hidden = true;
        document.getElementById('card-game-configuration').hidden = false;
        document.getElementById('game-theme-panel').hidden = false;
        document.getElementById('game-start-row').hidden = false;
        history.replaceState({ ...history.state, cardGameView: 'setup' }, '');
    }

    function endCurrentGame(keepSaved) {
        if (keepSaved && activeGameCompleted) {
            returnToGameSetup();
            if (saveState()) {
                setStatus('Hra je už dohraná a nie je medzi rozohranými hrami.', false);
                return true;
            }
            return false;
        }
        if (keepSaved && !saveState()) return false;
        if (!keepSaved) {
            state.inProgressGames = state.inProgressGames.filter((game) => game.id !== activeGameId);
            activeGameId = null;
            activeGameStartedAt = null;
            activeGameCompleted = false;
            activeGameTeacherName = '';
            activeGameInfo = '';
            saveDetailsFormGameId = null;
            undoHistory = [];
        }
        returnToGameSetup();
        if (saveState()) {
            setStatus(keepSaved
                ? 'Hra bola ukončená a uložená medzi rozohrané hry.'
                : 'Hra bola ukončená a vymazaná.', false);
            return true;
        }
        return false;
    }

    function deleteInProgressGame(gameId) {
        const game = state.inProgressGames.find((saved) => saved.id === gameId);
        if (!game || !window.confirm('Naozaj chceš vymazať túto rozohranú hru?')) return;
        state.inProgressGames = state.inProgressGames.filter((saved) => saved.id !== gameId);
        if (activeGameId === gameId) {
            activeGameId = null;
            activeGameStartedAt = null;
            activeGameCompleted = false;
            undoHistory = [];
            if (gameView === 'play') returnToGameSetup();
        }
        if (saveState()) setStatus('Rozohraná hra bola vymazaná.', false);
    }

    function resumeInProgressGame(gameId) {
        const game = state.inProgressGames.find((saved) => saved.id === gameId);
        if (!game) {
            setStatus('Rozohranú hru sa nepodarilo nájsť.', true);
            return;
        }
        Object.assign(state, {
            rows: game.state.rows,
            columns: game.state.columns,
            theme: game.state.theme,
            currentGameName: game.state.currentGameName || game.name || 'Hra',
            questions: game.state.questions.map((question) => ({ ...question })),
            players: uppercasePlayerNames(game.state.players),
            imagePoints: structuredClone(game.state.imagePoints),
            played: game.state.played.slice()
        });
        gameDeck = game.gameDeck.map((card) => ({ ...card }));
        pendingCardIndex = game.pendingCardIndex;
        activeGameId = game.id;
        activeGameStartedAt = game.startedAt;
        activeGameCompleted = false;
        activeGameTeacherName = typeof game.teacherName === 'string' ? game.teacherName : '';
        activeGameInfo = typeof game.info === 'string' ? game.info : '';
        saveDetailsFormGameId = null;
        undoHistory = Array.isArray(game.undoHistory)
            ? game.undoHistory.map((action) => ({ ...action }))
            : Array.isArray(game.state.undoHistory) ? game.state.undoHistory.map((action) => ({ ...action })) : [];
        gameView = 'play';

        elements.rows.value = String(state.rows);
        elements.columns.value = String(state.columns);
        renderQuestionGrid();
        renderPlayers();
        renderThemeOptions();
        renderThemeImages();
        elements.setup.hidden = false;
        elements.open.setAttribute('aria-expanded', 'true');
        history.replaceState({ ...history.state, cardGameView: 'setup' }, '');
        history.pushState({ ...history.state, cardGameView: 'play' }, '');
        showGamePlay();
        renderPlayGrid();
        updateCardFlipAvailability();
        renderScoreboard();
        updateUndoButton();
        saveState();
        elements.playGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function loadState() {
        try {
            const saved = localStorage.getItem(storageKey);
            if (!saved) return structuredClone(defaultState);
            const parsed = JSON.parse(saved);
            const customThemes = Array.isArray(parsed.customThemes)
                ? parsed.customThemes.filter((theme) =>
                    theme && typeof theme.id === 'string'
                    && typeof theme.name === 'string'
                    && Array.isArray(theme.images)
                    && theme.images.length === 5
                    && theme.images.every((image) => typeof image === 'string' && image.startsWith('data:image/')))
                    .map((theme) => ({
                        id: theme.id,
                        name: theme.name.slice(0, 40),
                        images: theme.images
                    }))
                : [];
            const savedTemplates = Array.isArray(parsed.savedTemplates)
                ? parsed.savedTemplates.filter((template) =>
                    template && typeof template.id === 'string'
                    && typeof template.name === 'string'
                    && Number.isInteger(template.rows)
                    && Number.isInteger(template.columns)
                    && Array.isArray(template.questions))
                : [];
            const inProgressGames = Array.isArray(parsed.inProgressGames)
                ? parsed.inProgressGames.filter((game) => {
                    const saved = game && game.state;
                    return game && typeof game.id === 'string'
                        && typeof game.startedAt === 'string'
                        && Number.isFinite(Date.parse(game.startedAt))
                        && saved && [4, 5, 6].includes(saved.rows)
                        && [4, 5, 6].includes(saved.columns)
                        && Array.isArray(saved.questions)
                        && saved.questions.length === saved.rows * saved.columns
                        && Array.isArray(saved.players)
                        && Array.isArray(saved.played)
                        && saved.imagePoints && saved.theme in saved.imagePoints
                        && Array.isArray(game.gameDeck)
                        && game.gameDeck.length === saved.questions.length;
                })
                : [];
            const imagePoints = Object.fromEntries(
                [...Object.keys(seasons), ...customThemes.map((theme) => `custom:${theme.id}`)]
                    .map((theme) => [theme, [1, 1, 1, 1, 1]])
            );
            return {
                rows: defaultState.rows,
                columns: defaultState.columns,
                theme: defaultState.theme,
                currentGameName: typeof parsed.currentGameName === 'string' ? parsed.currentGameName : '',
                questions: Array.from(defaultState.questions, () => ({
                    expression: '',
                    answer: '',
                    answerFormat: 'decimal'
                })),
                players: [],
                imagePoints,
                customThemes,
                savedTemplates,
                played: [],
                inProgressGames
            };
        } catch {
            elements.status.textContent = 'Uložené nastavenia sa nepodarilo načítať. Môžete pokračovať s novou hrou.';
            elements.status.classList.add('is-error');
            return structuredClone(defaultState);
        }
    }

    function clampSize(value) {
        const numeric = Number(value);
        return Number.isInteger(numeric) && numeric >= 4 && numeric <= 6 ? numeric : 4;
    }

    function saveState() {
        try {
            saveActiveGame();
            localStorage.setItem(storageKey, JSON.stringify(state));
            scheduleRemotePush();
            saveGameSession();
            renderInProgressGames();
            return true;
        } catch {
            elements.status.textContent = 'Nastavenia sa nepodarilo uložiť do tohto prehliadača.';
            elements.status.classList.add('is-error');
            return false;
        }
    }

    function setStatus(message, isError) {
        elements.status.textContent = message;
        elements.status.classList.toggle('is-error', Boolean(isError));
        if (isError && message) {
            const rect = elements.status.getBoundingClientRect();
            if (rect.top < 0 || rect.bottom > window.innerHeight) {
                elements.status.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    function updateNameConflict() {
        const name = elements.templateName.value.trim();
        const conflict = Boolean(name)
            && hasDuplicateName(state.savedTemplates, name, elements.savedTemplates.value);
        const startConflict = Boolean(name) && (hasDuplicateName(state.inProgressGames, name)
            || hasDuplicateName(state.savedTemplates.filter((template) => template.id !== elements.savedTemplates.value), name));
        elements.templateName.classList.toggle('is-duplicate', conflict);
        elements.templateNameError.hidden = !conflict;
        elements.templateForm.querySelector('button[type="submit"]').disabled = conflict;
        elements.start.disabled = startConflict;
    }

    function init() {
        gameView = 'closed';
        elements.setup.hidden = true;
        elements.open.setAttribute('aria-expanded', 'false');
        history.replaceState({ ...history.state, cardGameView: 'closed' }, '');
        [4, 5, 6].forEach((value) => {
            elements.rows.add(new Option(String(value), String(value)));
            elements.columns.add(new Option(String(value), String(value)));
        });
        elements.rows.value = String(state.rows);
        elements.columns.value = String(state.columns);
        recalculateAllQuestions();
        renderQuestionGrid();
        renderPlayers();
        renderSavedTemplates();
        renderThemeOptions();
        renderThemeImages();
        renderInProgressGames();
        if (gameView === 'play') {
            showGamePlay();
            renderPlayGrid();
            updateCardFlipAvailability();
            renderScoreboard();
            updateUndoButton();
            saveState();
        }

        elements.open.addEventListener('click', () => {
            elements.setup.hidden = false;
            elements.open.setAttribute('aria-expanded', 'true');
            gameView = elements.play.hidden ? 'setup' : 'play';
            history.replaceState({ ...history.state, cardGameView: gameView }, '');
            saveState();
            const heading = elements.setup.querySelector('.game-section-heading');
            const navbar = document.querySelector('.navbar.fixed-top');
            const navbarHeight = navbar ? navbar.offsetHeight : 0;
            window.scrollTo({
                top: window.scrollY + heading.getBoundingClientRect().top - navbarHeight + 2,
                behavior: 'smooth'
            });
        });
        elements.close.addEventListener('click', () => {
            elements.setup.hidden = true;
            elements.open.setAttribute('aria-expanded', 'false');
            gameView = 'closed';
            history.replaceState({ ...history.state, cardGameView: 'closed' }, '');
            saveState();
            elements.open.focus();
        });
        elements.rows.addEventListener('change', () => resizeBoard(Number(elements.rows.value), state.columns));
        elements.columns.addEventListener('change', () => resizeBoard(state.rows, Number(elements.columns.value)));
        elements.questionGrid.addEventListener('focusin', onQuestionFocus);
        elements.questionGrid.addEventListener('input', onQuestionInput);
        elements.questionGrid.addEventListener('keydown', onQuestionKeydown);
        elements.answerFormat.addEventListener('change', onAnswerFormatChange);
        document.querySelector('.math-toolbar').addEventListener('click', insertMath);
        elements.templateForm.addEventListener('submit', saveTemplate);
        elements.templateName.addEventListener('input', updateNameConflict);
        elements.savedTemplates.addEventListener('change', updateNameConflict);
        elements.savedTemplates.addEventListener('change', () => {
            updateTemplateActions();
            if (elements.savedTemplates.value) loadTemplate();
        });
        elements.deleteTemplate.addEventListener('click', deleteTemplate);
        elements.newTemplate.addEventListener('click', newTemplate);
        elements.playerForm.addEventListener('submit', addPlayer);
        elements.playerList.addEventListener('click', managePlayer);
        elements.theme.addEventListener('change', () => {
            if (elements.theme.value === '__add-theme') {
                elements.customThemeForm.hidden = false;
                elements.customThemeName.focus();
                elements.theme.value = state.theme;
                return;
            }
            state.theme = elements.theme.value;
            state.imagePoints[state.theme] ||= [1, 1, 1, 1, 1];
            renderThemeImages();
            updateThemeDeleteButton();
            saveState();
        });
        elements.deleteTheme.addEventListener('click', deleteCustomTheme);
        elements.customThemeForm.addEventListener('submit', addCustomTheme);
        document.getElementById('cancel-custom-theme').addEventListener('click', () => {
            elements.customThemeForm.reset();
            elements.customThemeForm.hidden = true;
        });
        elements.themeImageList.addEventListener('change', (event) => {
            const select = event.target.closest('[data-image-index]');
            if (!select) return;
            state.imagePoints[state.theme][Number(select.dataset.imageIndex)] = normalizePointChoice(select.value);
            saveState();
        });
        elements.start.addEventListener('click', startGame);
        elements.inProgressGamesList.addEventListener('click', (event) => {
            const deleteButton = event.target.closest('[data-delete-game]');
            if (deleteButton) {
                deleteInProgressGame(deleteButton.dataset.deleteGame);
                return;
            }
            const button = event.target.closest('[data-resume-game]');
            if (button) resumeInProgressGame(button.dataset.resumeGame);
        });
        document.getElementById('end-save-card-game').addEventListener('click', openSaveGameDetails);
        elements.saveGameDetailsForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const teacherName = elements.saveGameTeacher.value.trim();
            if (!teacherName) {
                elements.saveGameTeacher.focus();
                return;
            }
            activeGameTeacherName = teacherName;
            activeGameInfo = elements.saveGameInfo.value.trim();
            if (endCurrentGame(true)) elements.saveGameDetailsDialog.close();
        });
        document.getElementById('cancel-save-game-details').addEventListener('click', () => {
            elements.saveGameDetailsDialog.close();
        });
        document.getElementById('end-delete-card-game').addEventListener('click', () => {
            if (window.confirm('Naozaj chceš ukončiť a vymazať túto rozohranú hru?')) {
                endCurrentGame(false);
            }
        });
        document.getElementById('shuffle-cards').addEventListener('click', shuffleGameCards);
        elements.undo.addEventListener('click', undoLastGameStep);
        document.getElementById('edit-card-game').addEventListener('click', () => {
            elements.play.hidden = true;
            document.getElementById('card-game-configuration').hidden = false;
            document.getElementById('game-theme-panel').hidden = false;
            document.getElementById('game-start-row').hidden = false;
            gameView = 'setup';
            history.replaceState({ ...history.state, cardGameView: 'setup' }, '');
            saveState();
            setStatus('', false);
            elements.questionGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        elements.playGrid.addEventListener('click', chooseCard);
        elements.scoreboard.addEventListener('click', (event) => {
            const playerButton = event.target.closest('[data-award-player]');
            if (!playerButton || playerButton.disabled) return;
            awardPoints(Number(playerButton.dataset.awardPlayer));
        });
        window.addEventListener('popstate', (event) => {
            const view = event.state && event.state.cardGameView;
            if (view === 'play') {
                gameView = 'play';
                elements.setup.hidden = false;
                elements.open.setAttribute('aria-expanded', 'true');
                showGamePlay();
                renderPlayGrid();
                updateCardFlipAvailability();
                renderScoreboard();
                updateUndoButton();
            } else {
                gameView = 'setup';
                elements.setup.hidden = false;
                elements.open.setAttribute('aria-expanded', 'true');
                elements.play.hidden = true;
                document.getElementById('card-game-configuration').hidden = false;
                document.getElementById('game-theme-panel').hidden = false;
                document.getElementById('game-start-row').hidden = false;
                setStatus('', false);
            }
            saveState();
        });
    }

    function resizeBoard(rows, columns) {
        const nextCount = rows * columns;
        state.questions = Array.from({ length: nextCount }, (_, index) =>
            state.questions[index] || { expression: '', answer: '', answerFormat: 'decimal' });
        state.rows = rows;
        state.columns = columns;
        state.played = state.played.filter((index) => index < nextCount);
        renderQuestionGrid();
        saveState();
    }

    function renderQuestionGrid() {
        focusedExpression = null;
        syncAnswerFormatControl(null);
        elements.questionGrid.style.setProperty('--game-columns', state.columns);
        elements.questionGrid.style.setProperty('--game-rows', state.rows);
        elements.questionGrid.classList.toggle('is-compact', state.rows > 4 || state.columns > 4);
        elements.questionGrid.replaceChildren();
        state.questions.forEach((question, index) => {
            const card = document.createElement('label');
            card.className = 'question-card';
            const label = document.createElement('span');
            label.className = 'question-card-label';
            label.textContent = `Kartička ${index + 1}`;
            const expression = document.createElement('input');
            expression.type = 'text';
            expression.name = 'expression';
            expression.autocomplete = 'off';
            expression.maxLength = 100;
            expression.placeholder = 'Príklad';
            expression.setAttribute('aria-label', `Príklad na kartičke ${index + 1}`);
            expression.dataset.index = String(index);
            expression.value = question.expression;
            const preview = document.createElement('span');
            preview.className = 'question-preview';
            preview.dataset.previewIndex = String(index);
            preview.innerHTML = formatMath(question.expression);
            const error = document.createElement('span');
            error.className = 'question-error';
            error.textContent = 'Neplatný príklad.';
            error.hidden = !question.expression.trim() || Boolean(question.answer);
            const answer = document.createElement('div');
            answer.className = 'question-answer';
            answer.setAttribute('aria-label', `Výsledok na kartičke ${index + 1}`);
            card.append(label, expression, preview, error, answer);
            elements.questionGrid.appendChild(card);
            const result = updateQuestionAnswer(question, card);
            card.classList.toggle('has-invalid-expression', Boolean(question.expression.trim() && result === null));
            error.hidden = !question.expression.trim() || result !== null;
        });
    }

    function onQuestionFocus(event) {
        if (event.target.name !== 'expression') return;
        focusedExpression = event.target;
        const index = Number(focusedExpression.dataset.index);
        syncAnswerFormatControl(state.questions[index]);
    }

    function onQuestionInput(event) {
        const field = event.target;
        const index = Number(field.dataset.index);
        if (!Number.isInteger(index) || !state.questions[index]) return;
        if (field.name !== 'expression') return;
        const caret = field.selectionStart;
        const normalizeOperators = (value) => value
            .replace(/\*/g, '·')
            .replace(/[×·]/g, '·')
            .replace(/÷/g, ':')
            .replace(/-/g, '−')
            .replace(/\s*([+−·:])\s*/g, ' $1 ');
        const normalizedExpression = normalizeOperators(field.value);
        if (field.value !== normalizedExpression) {
            const normalizedCaret = normalizeOperators(field.value.slice(0, caret)).length;
            field.value = normalizedExpression;
            field.setSelectionRange(normalizedCaret, normalizedCaret);
        }
        state.questions[index].expression = field.value;
        const answerFormats = getAnswerFormatOptions(field.value);
        if (answerFormats.length) state.questions[index].answerFormat = answerFormats[0];
        const card = field.closest('.question-card');
        const result = updateQuestionAnswer(state.questions[index], card);
        card.querySelector('.question-preview').innerHTML = formatMath(field.value);
        card.classList.toggle('has-invalid-expression', Boolean(field.value.trim() && result === null));
        card.querySelector('.question-error').hidden = !field.value.trim() || result !== null;
        saveState();
    }

    function onAnswerFormatChange() {
        const index = Number(focusedExpression?.dataset.index);
        const question = state.questions[index];
        if (!question) return;
        const formats = getAnswerFormatOptions(question.expression);
        if (!formats.includes(elements.answerFormat.value)) return;
        question.answerFormat = elements.answerFormat.value;
        const card = focusedExpression.closest('.question-card');
        updateQuestionAnswer(question, card);
        saveState();
    }

    function updateQuestionAnswer(question, card) {
        question.answerFormat = normalizeAnswerFormat(question.answerFormat, question.expression);
        const result = calculateExpression(question.expression);
        question.answer = formatResult(result, question.answerFormat);
        card.querySelector('.question-answer').innerHTML = formatMath(question.answer);
        if (focusedExpression && Number(focusedExpression.dataset.index) === state.questions.indexOf(question)) {
            syncAnswerFormatControl(question);
        }
        return result;
    }

    function syncAnswerFormatControl(question) {
        const formats = question ? getAnswerFormatOptions(question.expression) : [];
        const options = [
            new Option('Vyber príklad', ''),
            ...formats.map((format) => new Option(answerFormatLabels[format], format))
        ];
        const currentOptions = [...elements.answerFormat.options].map((option) => [option.value, option.text]);
        const sameOptions = currentOptions.length === options.length
            && currentOptions.every((option, index) =>
                option[0] === options[index].value && option[1] === options[index].text);
        if (!sameOptions) elements.answerFormat.replaceChildren(...options);
        elements.answerFormat.disabled = formats.length === 0;
        elements.answerFormat.value = formats.length && question
            ? normalizeAnswerFormat(question.answerFormat, question.expression)
            : '';
    }

    function onQuestionKeydown(event) {
        const field = event.target;
        if (field.name !== 'expression') return;
        if (event.key === 'Enter') {
            event.preventDefault();
            return;
        }
        if ((event.key !== 'Backspace' && event.key !== 'Delete') || field.selectionStart !== field.selectionEnd) return;
        const caret = field.selectionStart;
        const match = event.key === 'Backspace'
            ? field.value.slice(0, caret).match(/\s*[+−·:]\s*$/)
            : field.value.slice(caret).match(/^\s*[+−·:]\s*/);
        if (!match) return;
        event.preventDefault();
        const start = event.key === 'Backspace' ? caret - match[0].length : caret;
        field.setRangeText('', start, start + match[0].length, 'start');
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function recalculateAllQuestions() {
        state.questions.forEach((question) => {
            question.answerFormat = normalizeAnswerFormat(question.answerFormat, question.expression);
            question.answer = formatResult(calculateExpression(question.expression), question.answerFormat);
        });
    }

    function calculateExpression(source) {
        if (!source.trim()) return null;
        const integerInput = source.trim();
        if (/^[01]+$/.test(integerInput)) {
            const binaryValue = Number.parseInt(integerInput, 2);
            return Number.isFinite(binaryValue) ? binaryValue : null;
        }
        const normalized = source
            .replace(/,/g, '.')
            .replace(/[×·]/g, '*')
            .replace(/[÷:]/g, '/')
            .replace(/−/g, '-')
            .replace(/²/g, '^2')
            .replace(/³/g, '^3')
            .replace(/√/g, 'sqrt')
            .replace(/∛/g, 'cbrt')
            .replace(/∜/g, 'fourthroot')
            .replace(/(?<![\d.])(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.])/g, '($1+$2/$3)')
            .replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)');
        const tokens = [];
        const tokenPattern = /\s*(fourthroot|cbrt|sqrt|\d+(?:\.\d+)?|[()+\-*/^])/gy;
        let offset = 0;
        while (offset < normalized.length) {
            tokenPattern.lastIndex = offset;
            const match = tokenPattern.exec(normalized);
            if (!match) return null;
            tokens.push(match[1]);
            offset = tokenPattern.lastIndex;
        }

        let position = 0;
        function parseExpression() {
            let value = parseTerm();
            while (tokens[position] === '+' || tokens[position] === '-') {
                const operator = tokens[position++];
                const right = parseTerm();
                value = operator === '+' ? value + right : value - right;
            }
            return value;
        }
        function parseTerm() {
            let value = parseUnary();
            while (tokens[position] === '*' || tokens[position] === '/') {
                const operator = tokens[position++];
                const right = parseUnary();
                if (operator === '/' && right === 0) throw new Error('Delenie nulou.');
                value = operator === '*' ? value * right : value / right;
            }
            return value;
        }
        function parseUnary() {
            if (tokens[position] === '+') {
                position += 1;
                return parseUnary();
            }
            if (tokens[position] === '-') {
                position += 1;
                return -parseUnary();
            }
            if (['sqrt', 'cbrt', 'fourthroot'].includes(tokens[position])) {
                const root = tokens[position];
                position += 1;
                const value = parseUnary();
                if (root === 'cbrt') return Math.cbrt(value);
                if (value < 0) throw new Error('Odmocnina zo záporného čísla.');
                return root === 'fourthroot' ? Math.sqrt(Math.sqrt(value)) : Math.sqrt(value);
            }
            return parsePower();
        }
        function parsePower() {
            let value = parsePrimary();
            if (tokens[position] === '^') {
                position += 1;
                value = Math.pow(value, parseUnary());
            }
            return value;
        }
        function parsePrimary() {
            const token = tokens[position++];
            if (token === '(') {
                const value = parseExpression();
                if (tokens[position++] !== ')') throw new Error('Chýba uzatváracia zátvorka.');
                return value;
            }
            if (!token || !/^\d+(?:\.\d+)?$/.test(token)) throw new Error('Neplatný výraz.');
            return Number(token);
        }

        try {
            const result = parseExpression();
            if (position !== tokens.length || !Number.isFinite(result)) return null;
            return result;
        } catch {
            return null;
        }
    }

    function formatResult(value, format) {
        if (value === null) return '';
        if (format === 'binary') {
            return Number.isInteger(value) ? value.toString(2) : formatDecimal(value);
        }
        if (format === 'fraction' || format === 'mixedFraction') return formatFraction(value);
        if (format === 'improperFraction') return formatFraction(value, false);
        if (format === 'percent') return `${formatDecimal(value * 100)}%`;
        return formatDecimal(value);
    }

    function formatDecimal(value) {
        const rounded = Math.round((value + Number.EPSILON) * 1e8) / 1e8;
        return String(rounded).replace('.', ',');
    }

    function formatFraction(value, useMixedNumber) {
        const rounded = Math.round((value + Number.EPSILON) * 1e8) / 1e8;
        if (Number.isInteger(rounded)) return String(rounded);

        const sign = rounded < 0 ? '-' : '';
        const target = Math.abs(rounded);
        let numeratorBeforePrevious = 0;
        let numeratorPrevious = 1;
        let denominatorBeforePrevious = 1;
        let denominatorPrevious = 0;
        let numerator = 0;
        let denominator = 1;
        let remainder = target;

        for (let iteration = 0; iteration < 32; iteration += 1) {
            const coefficient = Math.floor(remainder);
            const nextNumerator = coefficient * numeratorPrevious + numeratorBeforePrevious;
            const nextDenominator = coefficient * denominatorPrevious + denominatorBeforePrevious;
            if (nextDenominator > 100000000) break;
            numerator = nextNumerator;
            denominator = nextDenominator;
            if (Math.abs(numerator / denominator - target) < 1e-8) break;
            numeratorBeforePrevious = numeratorPrevious;
            numeratorPrevious = nextNumerator;
            denominatorBeforePrevious = denominatorPrevious;
            denominatorPrevious = nextDenominator;
            const fractionalPart = remainder - coefficient;
            if (fractionalPart < 1e-12) break;
            remainder = 1 / fractionalPart;
        }

        let first = numerator;
        let second = denominator;
        while (second) [first, second] = [second, first % second];
        const reducedNumerator = numerator / first;
        const reducedDenominator = denominator / first;
        if (useMixedNumber === false) return `${sign}${reducedNumerator}/${reducedDenominator}`;
        const whole = Math.floor(reducedNumerator / reducedDenominator);
        const fractionalNumerator = reducedNumerator % reducedDenominator;
        if (fractionalNumerator === 0) return `${sign}${whole}`;
        const fraction = `${fractionalNumerator}/${reducedDenominator}`;
        return whole > 0 ? `${sign}${whole} ${fraction}` : `${sign}${fraction}`;
    }

    function getAnswerFormatOptions(expression) {
        const source = expression.trim().replace(/,/g, '.');
        const normalized = source.replace(/\s/g, '');
        if (!normalized) return [];
        if (/^[01]+$/.test(source)) return ['decimal', 'binary'];
        if (/^[-+]?\d+$/.test(source)) return ['binary', 'decimal'];
        if (/^[-+]?\d+\s+\d+\s*\/\s*\d+$/.test(source)) {
            return ['improperFraction', 'decimal', 'percent'];
        }
        if (/^[-+]?\d+(?:\.\d+)?\/[-+]?\d+(?:\.\d+)?$/.test(normalized)) {
            const [numerator, denominator] = normalized.split('/').map(Number);
            const options = [];
            if (Number.isInteger(numerator) && Number.isInteger(denominator)
                && Math.abs(numerator) > Math.abs(denominator)
                && Math.abs(numerator) % Math.abs(denominator) !== 0) {
                options.push('mixedFraction');
            }
            options.push('decimal', 'percent');
            return options;
        }
        if (/^[-+]?\d+(?:\.\d+)?%$/.test(normalized)) {
            return ['decimal', 'fraction'];
        }
        if (/^[-+]?\d+\.\d+$/.test(normalized)) {
            return ['fraction', 'percent'];
        }
        if (normalized.includes('%')) return ['decimal', 'fraction'];
        if (normalized.includes('/')) return ['fraction', 'decimal'];
        if (/\d\.\d/.test(normalized)) return ['fraction', 'percent'];
        return [];
    }

    function normalizeAnswerFormat(format, expression) {
        const options = getAnswerFormatOptions(expression);
        return options.includes(format) ? format : options[0] || 'decimal';
    }

    function renderSavedTemplates() {
        const selected = elements.savedTemplates.value;
        elements.savedTemplates.replaceChildren(new Option('Vyberte uloženú hru', ''));
        state.savedTemplates.forEach((template) => {
            elements.savedTemplates.add(new Option(
                `${template.name} ${template.rows}x${template.columns}`,
                template.id
            ));
        });
        if (state.savedTemplates.some((template) => template.id === selected)) {
            elements.savedTemplates.value = selected;
        }
        updateTemplateActions();
        updateNameConflict();
    }

    function updateTemplateActions() {
        const selected = state.savedTemplates.some((template) => template.id === elements.savedTemplates.value);
        elements.deleteTemplate.disabled = !selected;
    }

    function deleteTemplate() {
        const index = state.savedTemplates.findIndex((template) => template.id === elements.savedTemplates.value);
        if (index < 0) return;
        if (!window.confirm(`Naozaj chceš vymazať hru „${state.savedTemplates[index].name}“?`)) return;
        const [template] = state.savedTemplates.splice(index, 1);
        if (!saveState()) {
            state.savedTemplates.splice(index, 0, template);
            renderSavedTemplates();
            elements.savedTemplates.value = template.id;
            return;
        }
        elements.savedTemplates.value = '';
        clearEditor();
        setStatus(`Hra „${template.name}“ bola vymazaná.`, false);
    }

    function clearEditor() {
        elements.savedTemplates.value = '';
        state.questions = state.questions.map(() => ({ expression: '', answer: '', answerFormat: 'decimal' }));
        state.played = [];
        state.currentGameName = '';
        elements.templateName.value = '';
        undoHistory = [];
        renderQuestionGrid();
        renderSavedTemplates();
        updateUndoButton();
        saveState();
    }

    function newTemplate() {
        clearEditor();
        elements.templateName.focus();
        setStatus('Môžete vytvoriť novú hru.', false);
    }

    function saveTemplate(event) {
        event.preventDefault();
        recalculateAllQuestions();
        if (state.questions.some((question) => !question.expression.trim() || !question.answer)) {
            setStatus('Vyplňte matematicky platný príklad do každej kartičky pred uložením.', true);
            const invalidField = [...elements.questionGrid.querySelectorAll('[name="expression"]')]
                .find((field) => !field.value.trim() || calculateExpression(field.value) === null);
            if (invalidField) invalidField.focus();
            return;
        }
        const name = elements.templateName.value.trim();
        if (!name) {
            setStatus('Zadajte názov uloženej hry.', true);
            return;
        }
        const selectedId = elements.savedTemplates.value;
        if (hasDuplicateName(state.savedTemplates, name, selectedId)) {
            setStatus('Hra s týmto názvom už existuje. Zvoľte iný názov.', true);
            elements.templateName.focus();
            return;
        }
        const existingIndex = state.savedTemplates.findIndex((item) => item.id === selectedId
            && hasDuplicateName([item], name));
        const template = {
            id: existingIndex >= 0 ? selectedId : crypto.randomUUID(),
            name,
            rows: state.rows,
            columns: state.columns,
            theme: state.theme,
            questions: state.questions.map((question) => ({ ...question })),
            imagePoints: Object.fromEntries(Object.entries(state.imagePoints)
                .map(([theme, points]) => [theme, points.slice()]))
        };
        const previousGameName = state.currentGameName;
        const previousTemplate = existingIndex >= 0 ? state.savedTemplates[existingIndex] : null;
        state.currentGameName = name;
        if (previousTemplate) state.savedTemplates[existingIndex] = template;
        else state.savedTemplates.push(template);
        if (!saveState()) {
            if (previousTemplate) state.savedTemplates[existingIndex] = previousTemplate;
            else state.savedTemplates.pop();
            state.currentGameName = previousGameName;
            return;
        }
        elements.templateName.value = name;
        renderSavedTemplates();
        elements.savedTemplates.value = template.id;
        updateTemplateActions();
        updateNameConflict();
        setStatus(`Hra „${name}“ bola uložená.`, false);
    }

    function loadTemplate() {
        const template = state.savedTemplates.find((item) => item.id === elements.savedTemplates.value);
        if (!template) {
            setStatus('Vyberte uloženú hru, ktorú chcete načítať.', true);
            return;
        }
        state.rows = clampSize(template.rows);
        state.columns = clampSize(template.columns);
        state.questions = Array.from({ length: state.rows * state.columns }, (_, index) => {
            const expression = String(template.questions[index]?.expression || '');
            return {
                expression,
                answer: '',
                answerFormat: normalizeAnswerFormat(template.questions[index]?.answerFormat, expression)
            };
        });
        recalculateAllQuestions();
        const hasTheme = seasons[template.theme] || state.customThemes.some((theme) => `custom:${theme.id}` === template.theme);
        state.theme = hasTheme ? template.theme : 'jar';
        state.currentGameName = template.name;
        elements.templateName.value = template.name;
        Object.entries(template.imagePoints || {}).forEach(([theme, points]) => {
            if (Array.isArray(points) && points.length === 5
                && points.every((point) => pointOptions.some((option) => String(option) === String(point)))
                && state.imagePoints[theme]) {
                state.imagePoints[theme] = points.map(normalizePointChoice);
            }
        });
        state.imagePoints[state.theme] ||= [1, 1, 1, 1, 1];
        elements.rows.value = String(state.rows);
        elements.columns.value = String(state.columns);
        undoHistory = [];
        renderThemeOptions();
        renderQuestionGrid();
        renderThemeImages();
        state.played = [];
        elements.play.hidden = true;
        document.getElementById('card-game-configuration').hidden = false;
        document.getElementById('game-theme-panel').hidden = false;
        document.getElementById('game-start-row').hidden = false;
        saveState();
        setStatus(`Načítala sa hra „${template.name}“.`, false);
    }

    function insertMath(event) {
        const button = event.target.closest('[data-math-insert]');
        if (!button) return;
        if (!focusedExpression || !elements.questionGrid.contains(focusedExpression)) {
            setStatus('Najskôr vyberte políčko príkladu, do ktorého chcete vložiť matematický zápis.', true);
            return;
        }
        let insertion = button.dataset.mathInsert;
        const start = focusedExpression.selectionStart;
        const end = focusedExpression.selectionEnd;
        const value = focusedExpression.value;
        if (['√', '∛', '∜'].includes(insertion) && end > start) {
            insertion += value.slice(start, end);
        }
        focusedExpression.value = `${value.slice(0, start)}${insertion}${value.slice(end)}`;
        const cursor = start + insertion.length;
        focusedExpression.setSelectionRange(cursor, cursor);
        focusedExpression.focus();
        focusedExpression.dispatchEvent(new Event('input', { bubbles: true }));
        setStatus('', false);
    }

    function addPlayer(event) {
        event.preventDefault();
        const name = elements.playerName.value.trim().toLocaleUpperCase('sk-SK');
        if (!name) return;
        state.players.push({ name, score: 0 });
        elements.playerForm.reset();
        renderPlayers();
        saveState();
        elements.playerName.focus();
    }

    function openSaveGameDetails() {
        if (activeGameCompleted) {
            endCurrentGame(true);
            return;
        }
        if (saveDetailsFormGameId !== activeGameId) {
            elements.saveGameDetailsForm.reset();
            elements.saveGameTeacher.value = activeGameTeacherName;
            elements.saveGameInfo.value = activeGameInfo;
            saveDetailsFormGameId = activeGameId;
        }
        elements.saveGameDetailsDialog.showModal();
        elements.saveGameTeacher.focus();
    }

    function uppercasePlayerNames(players) {
        return players.map((player) => ({
            ...player,
            name: typeof player.name === 'string' ? player.name.toLocaleUpperCase('sk-SK') : player.name
        }));
    }

    function managePlayer(event) {
        const button = event.target.closest('[data-player-action]');
        if (!button) return;
        const player = state.players[Number(button.dataset.playerIndex)];
        if (!player) return;
        if (button.dataset.playerAction === 'remove') {
            state.players.splice(Number(button.dataset.playerIndex), 1);
        } else {
            player.score += button.dataset.playerAction === 'add' ? 1 : -1;
        }
        renderPlayers();
        renderScoreboard();
        saveState();
    }

    function renderPlayers() {
        elements.playerList.replaceChildren();
        elements.noPlayersHint.hidden = state.players.length > 0;
        state.players.forEach((player, index) => {
            const row = document.createElement('div');
            row.className = 'player-row';
            const name = document.createElement('span');
            name.className = 'player-name';
            name.textContent = player.name;
            name.title = player.name;
            const controls = document.createElement('span');
            controls.className = 'player-score-controls';
            controls.append(
                playerActionButton('−', 'subtract', index, `Odobrať bod hráčovi ${player.name}`),
                scoreNode(player.score),
                playerActionButton('+', 'add', index, `Pridať bod hráčovi ${player.name}`)
            );
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'remove-player';
            remove.dataset.playerAction = 'remove';
            remove.dataset.playerIndex = String(index);
            remove.textContent = 'Odobrať hráča';
            remove.setAttribute('aria-label', `Odobrať hráča ${player.name}`);
            row.append(name, controls, remove);
            elements.playerList.appendChild(row);
        });
    }

    function playerActionButton(text, action, index, label) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.playerAction = action;
        button.dataset.playerIndex = String(index);
        button.textContent = text;
        button.setAttribute('aria-label', label);
        return button;
    }

    function scoreNode(score) {
        const scoreElement = document.createElement('strong');
        scoreElement.className = 'player-score';
        scoreElement.textContent = String(score);
        return scoreElement;
    }

    function renderThemeOptions() {
        elements.theme.replaceChildren();
        Object.entries(seasons).forEach(([id, season]) => {
            elements.theme.add(new Option(season.label, id));
        });
        state.customThemes.forEach((theme) => {
            elements.theme.add(new Option(theme.name, `custom:${theme.id}`));
        });
        elements.theme.add(new Option('+ Pridať tému…', '__add-theme'));
        if (![...elements.theme.options].some((option) => option.value === state.theme)) {
            state.theme = 'jar';
        }
        elements.theme.value = state.theme;
        updateThemeDeleteButton();
    }

    function updateThemeDeleteButton() {
        elements.deleteTheme.hidden = !state.theme.startsWith('custom:');
    }

    function deleteCustomTheme() {
        const index = state.customThemes.findIndex((theme) => `custom:${theme.id}` === state.theme);
        if (index < 0) return;
        const theme = state.customThemes[index];
        if (!window.confirm(`Naozaj chceš vymazať tému „${theme.name}“?`)) return;
        const themeId = state.theme;
        const previousPoints = state.imagePoints[themeId];
        state.customThemes.splice(index, 1);
        delete state.imagePoints[themeId];
        state.theme = 'jar';
        if (!saveState()) {
            state.customThemes.splice(index, 0, theme);
            state.imagePoints[themeId] = previousPoints;
            state.theme = themeId;
            return;
        }
        renderThemeOptions();
        renderThemeImages();
        setStatus(`Téma „${theme.name}“ bola vymazaná.`, false);
    }

    function getThemeInfo(themeId) {
        if (seasons[themeId]) return { ...seasons[themeId], images: seasons[themeId].images || null };
        const theme = state.customThemes.find((item) => `custom:${item.id}` === themeId);
        return theme ? { label: theme.name, images: theme.images, symbols: null } : seasons.jar;
    }

    function renderThemeImages() {
        const theme = getThemeInfo(state.theme);
        elements.themeImageList.replaceChildren();
        const images = theme.images || theme.symbols;
        images.forEach((imageValue, index) => {
            const card = document.createElement('label');
            card.className = 'theme-image-card';
            const image = document.createElement('span');
            image.className = 'theme-image-symbol';
            if (theme.images) {
                const preview = document.createElement('img');
                preview.src = imageValue;
                preview.alt = '';
                image.appendChild(preview);
            } else {
                image.textContent = imageValue;
                image.setAttribute('aria-hidden', 'true');
            }
            const points = document.createElement('select');
            points.dataset.imageIndex = String(index);
            points.setAttribute('aria-label', `Body za obrázok ${index + 1}`);
            pointOptions.forEach((value) => points.add(new Option(formatPointChoice(value), String(value))));
            points.value = String((state.imagePoints[state.theme] || [1, 1, 1, 1, 1])[index]);
            card.append(image, points);
            elements.themeImageList.appendChild(card);
        });
    }

    function formatPoints(value) {
        return `${value > 0 ? '+' : ''}${value} bod${Math.abs(value) === 1 ? '' : 'y'}`;
    }

    function normalizePointChoice(value) {
        if (value === onePointForSomeone) return onePointForSomeone;
        const numericValue = Number(value);
        return [-2, -1, 1, 2, 3].includes(numericValue) ? numericValue : 1;
    }

    function pointValue(choice) {
        return choice === onePointForSomeone ? 1 : Number(choice);
    }

    function formatPointChoice(choice) {
        return choice === onePointForSomeone
            ? `${formatPoints(1)} niekomu`
            : formatPoints(pointValue(choice));
    }

    async function addCustomTheme(event) {
        event.preventDefault();
        const name = elements.customThemeName.value.trim();
        const files = [...elements.customThemeImages.files];
        if (!name) {
            setStatus('Zadajte názov vlastnej témy.', true);
            return;
        }
        if (files.length !== 5) {
            setStatus('Pre vlastnú tému vyberte presne 5 obrázkov.', true);
            return;
        }

        const submit = elements.customThemeForm.querySelector('[type="submit"]');
        submit.disabled = true;
        setStatus('Pripravujem obrázky témy…', false);
        try {
            const images = await Promise.all(files.map(optimizeImage));
            const theme = { id: crypto.randomUUID(), name, images };
            const themeId = `custom:${theme.id}`;
            const previousTheme = state.theme;
            state.customThemes.push(theme);
            state.imagePoints[themeId] = [1, 1, 1, 1, 1];
            state.theme = themeId;
            if (!saveState()) {
                state.customThemes.pop();
                delete state.imagePoints[themeId];
                state.theme = previousTheme;
                renderThemeOptions();
                return;
            }
            elements.customThemeForm.reset();
            elements.customThemeForm.hidden = true;
            renderThemeOptions();
            renderThemeImages();
            setStatus('Vlastná téma bola uložená.', false);
        } catch (error) {
            setStatus(error instanceof Error ? error.message : 'Tému sa nepodarilo uložiť.', true);
        } finally {
            submit.disabled = false;
        }
    }

    async function optimizeImage(file) {
        if (!file.type.startsWith('image/')) throw new Error('Vyberte iba obrázkové súbory.');
        if (file.size > 20 * 1024 * 1024) throw new Error(`Obrázok „${file.name}“ je väčší než 20 MB.`);
        if (typeof createImageBitmap !== 'function') {
            throw new Error('Tento prehliadač nepodporuje spracovanie nahratých obrázkov.');
        }

        const bitmap = await createImageBitmap(file);
        try {
            const scale = Math.min(1, 760 / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Obrázok sa nepodarilo spracovať.');
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            for (const quality of [0.72, 0.55, 0.4]) {
                const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
                if (!blob) throw new Error(`Obrázok „${file.name}“ sa nepodarilo spracovať.`);
                if (blob.size <= 180 * 1024) return blobToDataUrl(blob);
            }
            throw new Error(`Obrázok „${file.name}“ je príliš veľký aj po zmenšení. Skúste menší obrázok.`);
        } finally {
            bitmap.close();
        }
    }

    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.addEventListener('load', () => resolve(reader.result));
            reader.addEventListener('error', () => reject(new Error('Obrázok sa nepodarilo načítať.')));
            reader.readAsDataURL(blob);
        });
    }

    function startGame() {
        if (!state.players.length) {
            setStatus('Pred začiatkom hry pridajte aspoň jedného hráča.', true);
            elements.playerName.focus();
            return;
        }
        const gameName = elements.templateName.value.trim();
        if (!gameName) {
            setStatus('Zadajte názov hry pred jej spustením.', true);
            elements.templateName.focus();
            return;
        }
        const otherTemplates = state.savedTemplates.filter((template) => template.id !== elements.savedTemplates.value);
        if (hasDuplicateName(state.inProgressGames, gameName) || hasDuplicateName(otherTemplates, gameName)) {
            setStatus('Hra s týmto názvom už existuje. Zvoľte iný názov.', true);
            elements.templateName.focus();
            return;
        }
        recalculateAllQuestions();
        if (state.questions.some((question) => !question.expression.trim() || !question.answer.trim())) {
            setStatus('Niektorý príklad sa nedá vypočítať. Skontrolujte matematický zápis v označených políčkach.', true);
            const invalidField = [...elements.questionGrid.querySelectorAll('[name="expression"]')]
                .find((field) => !field.value.trim() || calculateExpression(field.value) === null);
            if (invalidField) invalidField.focus();
            return;
        }
        state.currentGameName = gameName;
        state.played = [];
        undoHistory = [];
        pendingCardIndex = null;
        gameDeck = createShuffledDeck();
        beginInProgressGame();
        history.replaceState({ ...history.state, cardGameView: 'setup' }, '');
        history.pushState({ ...history.state, cardGameView: 'play' }, '');
        gameView = 'play';
        showGamePlay();
        renderPlayGrid();
        renderScoreboard();
        updateUndoButton();
        if (saveState()) setStatus('Hra je pripravená. Vyberte si kartičku.', false);
        elements.playGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function showGamePlay() {
        elements.playGameTitle.textContent = state.currentGameName;
        elements.play.hidden = false;
        document.getElementById('card-game-configuration').hidden = true;
        document.getElementById('game-theme-panel').hidden = true;
        document.getElementById('game-start-row').hidden = true;
    }

    function renderPlayGrid() {
        const isCompact = state.rows > 4 || state.columns > 4;
        elements.playGrid.style.setProperty('--game-columns', state.columns);
        elements.playGrid.style.setProperty('--game-rows', state.rows);
        elements.playGrid.classList.toggle('is-compact', isCompact);
        elements.playGrid.parentElement.classList.toggle('is-compact', isCompact);
        elements.play.classList.toggle('is-compact', isCompact);
        elements.playGrid.replaceChildren();
        gameDeck.forEach((deckCard, index) => {
            const question = state.questions[deckCard.questionIndex];
            const card = document.createElement('article');
            card.className = 'play-card';
            card.dataset.cardIndex = String(index);
            card.classList.toggle('is-flipped', deckCard.revealed);
            card.classList.toggle('is-complete', deckCard.awarded);

            const inner = document.createElement('div');
            inner.className = 'play-card-inner';
            const face = document.createElement('button');
            face.type = 'button';
            face.className = 'play-card-face';
            face.dataset.cardFace = String(index);
            face.disabled = deckCard.revealed || deckCard.awarded || pendingCardIndex !== null;
            face.setAttribute('aria-label', `Kartička ${index + 1}, príklad ${question.expression}`);
            const expressionPreview = document.createElement('span');
            expressionPreview.className = 'play-card-question';
            expressionPreview.innerHTML = formatMath(question.expression);
            face.appendChild(expressionPreview);

            const back = document.createElement('div');
            back.className = 'play-card-back';
            back.setAttribute('aria-hidden', String(!deckCard.revealed));
            const answer = document.createElement('div');
            answer.className = 'play-card-answer';
            answer.innerHTML = formatMath(question.answer);
            const image = document.createElement('div');
            image.className = 'play-card-image';
            renderCardImage(image, deckCard.imageIndex);
            const pointChoice = state.imagePoints[state.theme][deckCard.imageIndex];
            back.append(answer, image);

            if (deckCard.awarded) {
                const awarded = document.createElement('p');
                awarded.className = 'play-card-awarded';
                awarded.textContent = `${formatPoints(pointValue(pointChoice))} · ${deckCard.awardedTo || ''}`.trim();
                back.appendChild(awarded);
            } else {
                const points = document.createElement('p');
                points.className = 'play-card-points';
                points.textContent = `Pridaj ${formatPointChoice(pointChoice)}`;
                back.appendChild(points);
            }

            inner.append(face, back);
            card.appendChild(inner);
            elements.playGrid.appendChild(card);
        });
    }

    function renderCardImage(container, imageIndex) {
        const theme = getThemeInfo(state.theme);
        if (theme.images) {
            const image = document.createElement('img');
            image.src = theme.images[imageIndex];
            image.alt = '';
            container.appendChild(image);
        } else {
            container.textContent = theme.symbols[imageIndex];
        }
    }

    function createShuffledDeck() {
        const questionOrder = shuffleArray(state.questions.map((_, index) => index));
        const imageOrder = shuffleArray(state.questions.map((_, index) => index % 5));
        return questionOrder.map((questionIndex, position) => ({
            questionIndex,
            imageIndex: imageOrder[position],
            revealed: false,
            awarded: false
        }));
    }

    function shuffleArray(values) {
        const shuffled = values.slice();
        for (let index = shuffled.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }
        return shuffled;
    }

    function shuffleGameCards() {
        if (!gameDeck.length) return;
        pendingCardIndex = null;
        gameDeck = createShuffledDeck();
        state.played = [];
        undoHistory = [];
        if (!activeGameId || activeGameCompleted) beginInProgressGame();
        renderPlayGrid();
        renderScoreboard();
        updateUndoButton();
        if (saveState()) setStatus('Kartičky aj obrázky pod nimi boli náhodne premiešané.', false);
    }

    function chooseCard(event) {
        const face = event.target.closest('[data-card-face]');
        if (!face || pendingCardIndex !== null) return;
        const index = Number(face.dataset.cardFace);
        const deckCard = gameDeck[index];
        if (!deckCard || deckCard.revealed || deckCard.awarded) return;
        deckCard.revealed = true;
        pendingCardIndex = index;
        undoHistory.push({ type: 'reveal', cardIndex: index });
        const card = face.closest('.play-card');
        card.querySelector('.play-card-back').setAttribute('aria-hidden', 'false');
        card.classList.add('is-flipped');
        card.classList.add('awaiting-points');
        updateCardFlipAvailability();
        renderScoreboard();
        updateUndoButton();
        saveState();
    }

    function undoLastGameStep() {
        const action = undoHistory[undoHistory.length - 1];
        if (!action) return;
        const deckCard = gameDeck[action.cardIndex];
        if (!deckCard) {
            setStatus('Predchádzajúci krok sa nepodarilo vrátiť.', true);
            return;
        }
        if (action.type === 'award') {
            const player = state.players[action.playerIndex];
            if (!player || !Number.isFinite(action.points)) {
                setStatus('Pridelené body sa nepodarilo vrátiť.', true);
                return;
            }
            undoHistory.pop();
            player.score -= action.points;
            deckCard.awarded = false;
            delete deckCard.awardedTo;
            state.played = state.played.filter((index) => index !== action.cardIndex);
            pendingCardIndex = action.cardIndex;
            activeGameCompleted = false;
        } else if (action.type === 'reveal') {
            if (deckCard.awarded) {
                setStatus('Najskôr vráťte pridelené body.', true);
                return;
            }
            undoHistory.pop();
            deckCard.revealed = false;
            if (pendingCardIndex === action.cardIndex) pendingCardIndex = null;
        } else {
            setStatus('Predchádzajúci krok sa nepodarilo vrátiť.', true);
            return;
        }
        renderPlayGrid();
        updateCardFlipAvailability();
        renderPlayers();
        renderScoreboard();
        updateUndoButton();
        if (saveState()) {
            setStatus(action.type === 'award'
                ? 'Pridelené body boli odobraté. Kartička zostala odkrytá.'
                : 'Kartička bola znovu zakrytá.', false);
        }
    }

    function updateCardFlipAvailability() {
        gameDeck.forEach((deckCard, index) => {
            const face = elements.playGrid.querySelector(`[data-card-face="${index}"]`);
            if (face) {
                face.disabled = deckCard.revealed || deckCard.awarded || pendingCardIndex !== null;
            }
            const card = elements.playGrid.querySelector(`[data-card-index="${index}"]`);
            if (card) card.classList.toggle('awaiting-points', index === pendingCardIndex);
        });
    }

    function formatMath(value) {
        const escaped = value.replace(/[&<>"']/g, (character) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
        return escaped
            .replace(/([^+\-−×÷·:=()\s\/]+)\/([^+\-−×÷·:=()\s\/]+)/g, '<span class="math-fraction"><span>$1</span><span>$2</span></span>')
            .replace(/²/g, '<sup>2</sup>')
            .replace(/³/g, '<sup>3</sup>')
            .replace(/\^(\d+)/g, '<sup>$1</sup>');
    }

    function awardPoints(playerIndex) {
        const cardIndex = pendingCardIndex;
        const deckCard = gameDeck[cardIndex];
        const player = state.players[playerIndex];
        if (cardIndex === null || !deckCard || !deckCard.revealed || deckCard.awarded || !player) return;
        const pointChoice = state.imagePoints[state.theme][deckCard.imageIndex];
        const valueToAdd = pointValue(pointChoice);
        player.score += valueToAdd;
        deckCard.awarded = true;
        deckCard.awardedTo = player.name;
        state.played.push(cardIndex);
        undoHistory.push({ type: 'award', cardIndex, playerIndex, points: valueToAdd });
        pendingCardIndex = null;
        const card = elements.playGrid.querySelector(`[data-card-index="${cardIndex}"]`);
        card.classList.add('is-complete');
        card.classList.remove('awaiting-points');
        card.querySelector('.play-card-points').remove();
        const back = card.querySelector('.play-card-back');
        const awarded = document.createElement('p');
        awarded.className = 'play-card-awarded';
        awarded.textContent = `${formatPoints(valueToAdd)} · ${player.name}`;
        back.appendChild(awarded);
        updateCardFlipAvailability();
        renderPlayers();
        renderScoreboard();
        updateUndoButton();
        const isFinished = state.played.length === state.questions.length;
        if (isFinished) {
            state.inProgressGames = state.inProgressGames.filter((game) => game.id !== activeGameId);
            activeGameCompleted = true;
        }
        if (saveState()) {
            if (isFinished) {
                setStatus('Všetky kartičky sú odohrané. Hru môžete upraviť a spustiť znova.', false);
            } else {
                setStatus(`${formatPoints(valueToAdd)} pridané hráčovi ${player.name}. Vyberte ďalšiu kartičku.`, false);
            }
        }
    }

    function renderScoreboard() {
        elements.scoreboard.replaceChildren();
        const hasManyPlayers = state.players.length > 6;
        elements.scorePanel.classList.toggle('has-many-players', hasManyPlayers);
        elements.scoreboard.classList.toggle('has-many-players', hasManyPlayers);
        if (hasManyPlayers) {
            elements.scoreboard.style.setProperty('--scoreboard-rows', Math.ceil(state.players.length / 2));
        } else {
            elements.scoreboard.style.removeProperty('--scoreboard-rows');
        }
        const pendingCard = pendingCardIndex === null ? null : gameDeck[pendingCardIndex];
        const pendingPoints = pendingCard ? state.imagePoints[state.theme][pendingCard.imageIndex] : null;
        elements.awardInstruction.textContent = pendingCard
            ? `Pridaj ${formatPointChoice(pendingPoints)} – ťukni na meno hráča.`
            : 'Po otočení kartičky ťukni na meno, komu priradiť body.';
        state.players.forEach((player, index) => {
            const row = document.createElement('div');
            row.className = 'play-score-row';
            const name = document.createElement('button');
            name.type = 'button';
            name.className = 'play-score-name';
            name.dataset.awardPlayer = String(index);
            name.disabled = pendingCardIndex === null;
            name.textContent = player.name;
            name.title = player.name;
            name.setAttribute('aria-label', pendingPoints === null
                ? `Hráč ${player.name}`
                : `Pridať ${formatPointChoice(pendingPoints)} hráčovi ${player.name}`);
            const score = scoreNode(player.score);
            row.append(name, score);
            elements.scoreboard.appendChild(row);
        });
        renderPlayThemePoints();
    }

    function renderPlayThemePoints() {
        const theme = getThemeInfo(state.theme);
        const pointsByImage = state.imagePoints[state.theme] || [1, 1, 1, 1, 1];
        const heading = document.createElement('h4');
        heading.className = 'play-theme-points-title';
        heading.textContent = `Obrázky a body · ${theme.label}`;
        elements.playThemePoints.replaceChildren(heading);

        (theme.images || theme.symbols).forEach((imageValue, index) => {
            const item = document.createElement('div');
            item.className = 'play-theme-point-item';
            const image = document.createElement('span');
            image.className = 'play-theme-point-image';
            if (theme.images) {
                const preview = document.createElement('img');
                preview.src = imageValue;
                preview.alt = '';
                image.appendChild(preview);
            } else {
                image.textContent = imageValue;
                image.setAttribute('aria-hidden', 'true');
            }
            const points = document.createElement('span');
            points.className = 'play-theme-point-value';
            points.textContent = formatPointChoice(pointsByImage[index]);
            item.append(image, points);
            elements.playThemePoints.appendChild(item);
        });
    }

    const remoteTable = 'hry_online_ulozene';
    const remoteConfig = window.MATIKAPLUS_SUPABASE;
    let remoteClient = null;
    let remoteReady = false;
    let remoteSyncing = false;
    let remotePushTimer = null;
    const remoteKnown = new Map();

    function getRemoteClient() {
        if (remoteClient) return remoteClient;
        if (!window.supabase || !remoteConfig || !remoteConfig.url || !remoteConfig.publishableKey) return null;
        remoteClient = window.supabase.createClient(remoteConfig.url, remoteConfig.publishableKey, {
            auth: {
                persistSession: true,
                storage: window.sessionStorage,
                storageKey: 'matika-auth-session',
                autoRefreshToken: true,
                detectSessionInUrl: false
            }
        });
        return remoteClient;
    }

    function localSharedItems() {
        return [
            ...state.inProgressGames.map((item) => ({ id: item.id, typ: 'hra', data: item })),
            ...state.savedTemplates.map((item) => ({ id: item.id, typ: 'sablona', data: item }))
        ];
    }

    function showSharedStorageMessage(message) {
        setStatus(message, true);
    }

    async function syncFromRemote() {
        const client = getRemoteClient();
        if (!client || remoteSyncing) return;
        remoteSyncing = true;
        try {
            if (remotePushTimer) {
                clearTimeout(remotePushTimer);
                remotePushTimer = null;
                await pushRemote();
            }
            const { data: sessionData } = await client.auth.getSession();
            if (!sessionData || !sessionData.session) {
                showSharedStorageMessage('Pre zdieľané ukladanie hier sa prihláste v Knižnici. Hry sa zatiaľ ukladajú len v tomto prehliadači.');
                return;
            }
            const { data, error } = await client.from(remoteTable).select('id,typ,data');
            if (error) throw error;
            const remoteItems = data || [];
            const remoteIds = new Set(remoteItems.map((row) => row.id));
            const keepLocal = (item) => !remoteIds.has(item.id) && !remoteKnown.has(item.id) || item.id === activeGameId;
            const remoteGames = remoteItems.filter((row) => row.typ === 'hra' && row.id !== activeGameId).map((row) => row.data);
            const remoteTemplates = remoteItems.filter((row) => row.typ === 'sablona').map((row) => row.data);
            state.inProgressGames = [...remoteGames, ...state.inProgressGames.filter(keepLocal)];
            state.savedTemplates = [...remoteTemplates, ...state.savedTemplates.filter(keepLocal)];
            remoteKnown.clear();
            remoteItems.forEach((row) => remoteKnown.set(row.id, JSON.stringify(row.data)));
            remoteReady = true;
            localStorage.setItem(storageKey, JSON.stringify(state));
            renderInProgressGames();
            renderSavedTemplates();
            await pushRemote();
        } catch {
            setStatus('Zdieľané hry sa nepodarilo načítať. Skúste stránku obnoviť.', true);
        } finally {
            remoteSyncing = false;
        }
    }

    async function pushRemote() {
        const client = getRemoteClient();
        if (!client || !remoteReady) return;
        const items = localSharedItems();
        const changed = items.filter((item) => remoteKnown.get(item.id) !== JSON.stringify(item.data));
        const currentIds = new Set(items.map((item) => item.id));
        const removed = [...remoteKnown.keys()].filter((id) => !currentIds.has(id));
        try {
            if (changed.length) {
                const { error } = await client.from(remoteTable).upsert(
                    changed.map((item) => ({ id: item.id, typ: item.typ, data: item.data, updated_at: new Date().toISOString() }))
                );
                if (error) throw error;
                changed.forEach((item) => remoteKnown.set(item.id, JSON.stringify(item.data)));
            }
            if (removed.length) {
                const { error } = await client.from(remoteTable).delete().in('id', removed);
                if (error) throw error;
                removed.forEach((id) => remoteKnown.delete(id));
            }
        } catch {
            setStatus('Zmeny sa nepodarilo uložiť do zdieľaného úložiska. Skúste to znova.', true);
        }
    }

    function scheduleRemotePush() {
        if (!remoteReady) return;
        clearTimeout(remotePushTimer);
        remotePushTimer = setTimeout(() => {
            remotePushTimer = null;
            pushRemote();
        }, 700);
    }

    window.addEventListener('focus', () => {
        if (remoteReady && gameView !== 'play') syncFromRemote();
    });

    async function requireLogin() {
        const client = getRemoteClient();
        let session = null;
        try {
            if (client) session = (await client.auth.getSession()).data.session;
        } catch {
            session = null;
        }
        if (!session) {
            window.location.replace('kniznica.html');
            return false;
        }
        document.documentElement.style.visibility = '';
        window.addEventListener('pageshow', async (event) => {
            if (!event.persisted) return;
            const { data } = await client.auth.getSession();
            if (!data.session) window.location.replace('kniznica.html');
        });
        return true;
    }

    document.documentElement.style.visibility = 'hidden';
    restoreGameSession();
    init();
    requireLogin().then((allowed) => {
        if (allowed) syncFromRemote();
    });
})();
