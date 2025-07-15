class UIManager {
    constructor(game) {
        this.game = game;
        this.initializeLanguage();
        this.initializeEventListeners();
    }

    initializeLanguage() {
        this.translations = {
            en: {
                title: 'Battleship',
                chooseMode: 'Choose Game Mode',
                vsComputer: 'vs Computer',
                vsPlayer: 'vs Player',
                onlineMultiplayer: 'Online Multiplayer',
                chooseDifficulty: 'Choose AI Difficulty',
                difficultyEasy: 'Easy',
                difficultyMedium: 'Medium',
                difficultyHard: 'Hard',
                difficultyEasyDesc: 'Random attacks, basic ship placement',
                difficultyMediumDesc: 'Smart hunting, strategic placement',
                difficultyHardDesc: 'Probability-based AI, optimal strategy',
                startGame: 'Start Game',
                back: 'Back',
                player1: 'Player 1',
                player2: 'Player 2',
                computer: 'Computer',
                placeShips: 'Place Your Ships',
                autoPlace: 'Auto Place',
                rotateShip: 'Rotate Ship',
                clearAll: 'Clear All',
                newGame: 'New Game',
                saveGame: 'Save Game',
                loadGame: 'Load Game',
                gameOver: 'Game Over!',
                winner: 'Winner',
                playAgain: 'Play Again',
                passDevice: 'Pass Device',
                handDevice: 'Hand the device to the next player',
                continue: 'Continue',
                hits: 'Hits',
                misses: 'Misses',
                accuracy: 'Accuracy',
                shots: 'Shots',
                time: 'Time',
                shipsLeft: 'Ships Left',
                cumulativeStats: 'Cumulative Statistics',
                gamesPlayed: 'Games Played',
                gamesWon: 'Games Won',
                winRate: 'Win Rate',
                avgAccuracy: 'Avg Accuracy',
                totalTime: 'Total Time',
                enterName: 'Please enter your name',
                enterRoomCode: 'Please enter a room code',
                yourTurn: 'Your Turn',
                ships: {
                    Carrier: 'Carrier',
                    Battleship: 'Battleship',
                    Cruiser: 'Cruiser',
                    Submarine: 'Submarine',
                    Destroyer: 'Destroyer'
                }
            },
            de: {
                title: 'Schiffe Versenken',
                chooseMode: 'Spielmodus Wählen',
                vsComputer: 'vs Computer',
                vsPlayer: 'vs Spieler',
                onlineMultiplayer: 'Online Mehrspieler',
                chooseDifficulty: 'KI-Schwierigkeit Wählen',
                difficultyEasy: 'Einfach',
                difficultyMedium: 'Mittel',
                difficultyHard: 'Schwer',
                difficultyEasyDesc: 'Zufällige Angriffe, einfache Schiffsplatzierung',
                difficultyMediumDesc: 'Intelligente Jagd, strategische Platzierung',
                difficultyHardDesc: 'Wahrscheinlichkeits-KI, optimale Strategie',
                startGame: 'Spiel Starten',
                back: 'Zurück',
                player1: 'Spieler 1',
                player2: 'Spieler 2',
                computer: 'Computer',
                placeShips: 'Platziere Deine Schiffe',
                autoPlace: 'Auto Platzieren',
                rotateShip: 'Schiff Drehen',
                clearAll: 'Alle Löschen',
                newGame: 'Neues Spiel',
                saveGame: 'Spiel Speichern',
                loadGame: 'Spiel Laden',
                gameOver: 'Spiel Beendet!',
                winner: 'Gewinner',
                playAgain: 'Nochmal Spielen',
                passDevice: 'Gerät Weitergeben',
                handDevice: 'Gib das Gerät an den nächsten Spieler weiter',
                continue: 'Weiter',
                hits: 'Treffer',
                misses: 'Fehlschüsse',
                accuracy: 'Genauigkeit',
                shots: 'Schüsse',
                time: 'Zeit',
                shipsLeft: 'Schiffe Übrig',
                cumulativeStats: 'Gesamtstatistiken',
                gamesPlayed: 'Spiele Gespielt',
                gamesWon: 'Spiele Gewonnen',
                winRate: 'Gewinnrate',
                avgAccuracy: 'Ø Genauigkeit',
                totalTime: 'Gesamtzeit',
                enterName: 'Bitte geben Sie Ihren Namen ein',
                enterRoomCode: 'Bitte geben Sie einen Raumcode ein',
                yourTurn: 'Ihr Zug',
                ships: {
                    Carrier: 'Flugzeugträger',
                    Battleship: 'Schlachtschiff',
                    Cruiser: 'Kreuzer',
                    Submarine: 'U-Boot',
                    Destroyer: 'Zerstörer'
                }
            }
        };
    }

    initializeEventListeners() {
        // Theme and language controls
        document.getElementById('lang-en').addEventListener('click', () => this.setLanguage('en'));
        document.getElementById('lang-de').addEventListener('click', () => this.setLanguage('de'));
        document.getElementById('theme-dark').addEventListener('click', () => this.game.setTheme('dark'));
        document.getElementById('theme-light').addEventListener('click', () => this.game.setTheme('light'));
        document.getElementById('theme-ocean').addEventListener('click', () => this.game.setTheme('ocean'));
        
        // Game controls
        document.getElementById('new-game').addEventListener('click', () => this.game.newGame());
        document.getElementById('save-game').addEventListener('click', () => this.game.saveGame());
        document.getElementById('load-game').addEventListener('click', () => this.game.loadGame());
        
        // Game mode selection
        document.getElementById('vs-computer').addEventListener('click', () => this.showDifficultySelection());
        document.getElementById('vs-player').addEventListener('click', () => this.game.startGameMode('player'));
        document.getElementById('online-multiplayer').addEventListener('click', () => this.game.startOnlineMode());
        
        // Difficulty selection
        document.getElementById('difficulty-easy').addEventListener('click', () => this.selectDifficulty('easy'));
        document.getElementById('difficulty-medium').addEventListener('click', () => this.selectDifficulty('medium'));
        document.getElementById('difficulty-hard').addEventListener('click', () => this.selectDifficulty('hard'));
        document.getElementById('start-computer-game').addEventListener('click', () => this.startComputerGame());
        document.getElementById('back-to-modes').addEventListener('click', () => this.hideDifficultySelection());
        
        // Ship placement controls
        document.getElementById('auto-place').addEventListener('click', () => this.game.autoPlaceShips());
        document.getElementById('rotate-ship').addEventListener('click', () => this.game.rotateShip());
        document.getElementById('clear-ships').addEventListener('click', () => this.game.clearShips());
        document.getElementById('start-game').addEventListener('click', () => this.game.startGamePlay());
        
        // Transition and game over
        document.getElementById('continue-game').addEventListener('click', () => this.continueGame());
        document.getElementById('play-again').addEventListener('click', () => this.game.newGame());
        
        // File handling
        document.getElementById('file-input').addEventListener('change', (e) => this.game.handleFileLoad(e));
        
        // Online multiplayer controls
        document.getElementById('continue-with-name').addEventListener('click', () => this.continueWithName());
        document.getElementById('cancel-online').addEventListener('click', () => this.cancelOnline());
        document.getElementById('create-room').addEventListener('click', () => this.createRoom());
        document.getElementById('join-room').addEventListener('click', () => this.showJoinRoom());
        document.getElementById('back-to-name').addEventListener('click', () => this.showNameEntry());
        document.getElementById('join-room-confirm').addEventListener('click', () => this.joinRoom());
        document.getElementById('cancel-create-room').addEventListener('click', () => this.showRoomSelection());
        document.getElementById('cancel-join-room').addEventListener('click', () => this.showRoomSelection());
        document.getElementById('retry-connection').addEventListener('click', () => this.retryConnection());
        document.getElementById('back-to-offline').addEventListener('click', () => this.cancelOnline());
        
        // Room code input formatting
        document.getElementById('room-code-input').addEventListener('input', (e) => {
            e.target.value = e.target.value.toUpperCase();
        });
        
        // Enter key handling
        document.getElementById('player-name').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.continueWithName();
        });
        document.getElementById('room-code-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
    }

    setLanguage(lang) {
        this.game.currentLanguage = lang;
        document.getElementById('lang-en').classList.toggle('active', lang === 'en');
        document.getElementById('lang-de').classList.toggle('active', lang === 'de');
        this.updateLanguageDisplay();
    }

    updateLanguageDisplay() {
        const t = this.translations[this.game.currentLanguage];
        
        // Main UI elements
        document.getElementById('setup-title').textContent = t.chooseMode;
        document.getElementById('vs-computer').textContent = t.vsComputer;
        document.getElementById('vs-player').textContent = t.vsPlayer;
        document.getElementById('online-multiplayer').textContent = t.onlineMultiplayer;
        document.getElementById('placement-title').textContent = t.placeShips;
        document.getElementById('auto-place').textContent = t.autoPlace;
        document.getElementById('rotate-ship').textContent = t.rotateShip;
        document.getElementById('clear-ships').textContent = t.clearAll;
        document.getElementById('start-game').textContent = t.startGame;
        document.getElementById('new-game').textContent = t.newGame;
        document.getElementById('save-game').textContent = t.saveGame;
        document.getElementById('load-game').textContent = t.loadGame;
        document.getElementById('game-over-title').textContent = t.gameOver;
        document.getElementById('play-again').textContent = t.playAgain;
        document.getElementById('transition-title').textContent = t.passDevice;
        document.getElementById('transition-message').textContent = t.handDevice;
        document.getElementById('continue-game').textContent = t.continue;
        
        // Difficulty selection elements
        document.getElementById('difficulty-title').textContent = t.chooseDifficulty;
        document.querySelector('#difficulty-easy .difficulty-name').textContent = t.difficultyEasy;
        document.querySelector('#difficulty-medium .difficulty-name').textContent = t.difficultyMedium;
        document.querySelector('#difficulty-hard .difficulty-name').textContent = t.difficultyHard;
        document.querySelector('#difficulty-easy .difficulty-desc').textContent = t.difficultyEasyDesc;
        document.querySelector('#difficulty-medium .difficulty-desc').textContent = t.difficultyMediumDesc;
        document.querySelector('#difficulty-hard .difficulty-desc').textContent = t.difficultyHardDesc;
        document.getElementById('start-computer-game').textContent = t.startGame;
        document.getElementById('back-to-modes').textContent = t.back;
        
        // Online multiplayer elements
        document.getElementById('online-title').textContent = t.onlineMultiplayer;
        document.getElementById('name-label').textContent = t.enterName.replace('Please ', '').replace('Bitte ', '') + ':';
        document.getElementById('room-code-label').textContent = t.enterRoomCode.replace('Please ', '').replace('Bitte ', '') + ':';
        
        // Turn indicators
        document.getElementById('player1-turn').textContent = t.yourTurn;
        document.getElementById('player2-turn').textContent = t.yourTurn;
        
        this.updatePlayerTitles();
        this.updateShipList();
        this.updateDifficultyDisplay();
    }

    updatePlayerTitles() {
        const t = this.translations[this.game.currentLanguage];
        if (this.game.gameMode === 'computer') {
            document.getElementById('player1-title').textContent = t.player1;
            document.getElementById('player2-title').textContent = t.computer;
        } else if (this.game.gameMode === 'online') {
            document.getElementById('player1-title').textContent = this.game.playerNumber === 1 ? this.game.playerName : this.game.opponentName;
            document.getElementById('player2-title').textContent = this.game.playerNumber === 2 ? this.game.playerName : this.game.opponentName;
        } else {
            document.getElementById('player1-title').textContent = t.player1;
            document.getElementById('player2-title').textContent = t.player2;
        }
    }

    // Difficulty selection methods
    showDifficultySelection() {
        document.getElementById('difficulty-selection').classList.remove('hidden');
        document.querySelector('.mode-selection').classList.add('hidden');
        document.getElementById('setup-title').textContent = this.translations[this.game.currentLanguage].chooseDifficulty;
    }

    hideDifficultySelection() {
        document.getElementById('difficulty-selection').classList.add('hidden');
        document.querySelector('.mode-selection').classList.remove('hidden');
        document.getElementById('setup-title').textContent = this.translations[this.game.currentLanguage].chooseMode;
    }

    selectDifficulty(difficulty) {
        // Update active button
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`difficulty-${difficulty}`).classList.add('active');
        
        // Set game difficulty
        this.game.setDifficulty(difficulty);
    }

    startComputerGame() {
        this.hideDifficultySelection();
        this.game.startGameMode('computer');
    }

    updateDifficultyDisplay() {
        const difficultyIndicator = document.getElementById('difficulty-indicator');
        const currentDifficultySpan = document.getElementById('current-difficulty');
        
        if (this.game.gameMode === 'computer') {
            const t = this.translations[this.game.currentLanguage];
            let difficultyText = '';
            
            switch (this.game.difficulty) {
                case 'easy':
                    difficultyText = t.difficultyEasy;
                    break;
                case 'medium':
                    difficultyText = t.difficultyMedium;
                    break;
                case 'hard':
                    difficultyText = t.difficultyHard;
                    break;
            }
            
            currentDifficultySpan.textContent = difficultyText;
            difficultyIndicator.classList.remove('hidden');
        } else {
            difficultyIndicator.classList.add('hidden');
        }
    }

    // Screen management
    showGameSetup() {
        document.getElementById('game-setup').classList.remove('hidden');
        document.getElementById('game-area').classList.add('hidden');
        document.getElementById('ship-placement').classList.add('hidden');
        document.getElementById('game-over').classList.add('hidden');
        document.getElementById('transition-screen').classList.add('hidden');
        document.getElementById('online-setup').classList.add('hidden');
        this.hideDifficultySelection();
    }

    showGameArea() {
        document.getElementById('game-setup').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        document.getElementById('ship-placement').classList.remove('hidden');
        this.updatePlayerTitles();
        this.updateDifficultyDisplay();
    }

    showShipPlacement() {
        document.getElementById('ship-placement').classList.remove('hidden');
    }

    hideShipPlacement() {
        document.getElementById('ship-placement').classList.add('hidden');
    }

    showGameOver(winner) {
        document.getElementById('game-over').classList.remove('hidden');
        this.displayGameOverStats(winner);
    }

    showTransitionScreen() {
        const t = this.translations[this.game.currentLanguage];
        document.getElementById('transition-title').textContent = t.passDevice;
        
        if (this.game.gamePhase === 'placement') {
            document.getElementById('transition-message').textContent = 
                `${t.handDevice} (${this.game.currentPlayer === 2 ? t.player2 : t.player1})`;
        } else {
            document.getElementById('transition-message').textContent = 
                `${t.handDevice} (${this.game.currentPlayer === 1 ? t.player1 : t.player2})`;
        }
        
        document.getElementById('transition-screen').classList.remove('hidden');
    }

    continueGame() {
        document.getElementById('transition-screen').classList.add('hidden');
        
        if (this.game.gamePhase === 'placement') {
            this.updateBoardDisplay();
            this.game.selectShipForPlacement();
        } else if (this.game.gamePhase === 'playing') {
            this.updateBoardDisplay();
            this.updateTurnIndicators();
        }
    }

    // Online setup management
    showOnlineSetup() {
        document.getElementById('online-setup').classList.remove('hidden');
        this.showNameEntry();
    }

    hideOnlineSetup() {
        document.getElementById('online-setup').classList.add('hidden');
    }

    showNameEntry() {
        document.getElementById('name-entry-screen').classList.remove('hidden');
        document.getElementById('room-selection-screen').classList.add('hidden');
        document.getElementById('create-room-screen').classList.add('hidden');
        document.getElementById('join-room-screen').classList.add('hidden');
        document.getElementById('connection-error').classList.add('hidden');
        document.getElementById('player-name').focus();
    }

    continueWithName() {
        const name = document.getElementById('player-name').value.trim();
        if (!name) {
            alert(this.translations[this.game.currentLanguage].enterName);
            return;
        }
        
        this.game.playerName = name;
        this.showRoomSelection();
    }

    showRoomSelection() {
        document.getElementById('name-entry-screen').classList.add('hidden');
        document.getElementById('room-selection-screen').classList.remove('hidden');
    }

    createRoom() {
        document.getElementById('room-selection-screen').classList.add('hidden');
        document.getElementById('create-room-screen').classList.remove('hidden');
        document.getElementById('create-room-message').classList.remove('hidden');
        document.getElementById('room-code-container').classList.add('hidden');
        
        this.game.websocket.send('create_room');
    }

    handleRoomCreated(data) {
        document.getElementById('create-room-message').classList.add('hidden');
        document.getElementById('room-code-container').classList.remove('hidden');
        document.getElementById('room-code').textContent = data.room_id;
    }

    showJoinRoom() {
        document.getElementById('room-selection-screen').classList.add('hidden');
        document.getElementById('join-room-screen').classList.remove('hidden');
        document.getElementById('room-code-input').focus();
    }

    joinRoom() {
        const roomCode = document.getElementById('room-code-input').value.trim().toUpperCase();
        if (!roomCode) {
            alert(this.translations[this.game.currentLanguage].enterRoomCode);
            return;
        }
        
        this.game.websocket.send('join_room', { room_id: roomCode });
    }

    cancelOnline() {
        this.hideOnlineSetup();
        this.clearInputs();
    }

    showConnectionError(message) {
        document.getElementById('error-message').textContent = message;
        document.getElementById('name-entry-screen').classList.add('hidden');
        document.getElementById('room-selection-screen').classList.add('hidden');
        document.getElementById('create-room-screen').classList.add('hidden');
        document.getElementById('join-room-screen').classList.add('hidden');
        document.getElementById('connection-error').classList.remove('hidden');
    }

    retryConnection() {
        this.game.websocket.connect();
        setTimeout(() => {
            if (this.game.websocket.isConnected) {
                this.showNameEntry();
            }
        }, 1000);
    }

    clearInputs() {
        document.getElementById('player-name').value = '';
        document.getElementById('room-code-input').value = '';
    }

    // Board management
    createBoards() {
        this.createBoard('player1-board', 1);
        this.createBoard('player2-board', 2);
    }

    createBoard(elementId, playerNum) {
        const board = document.getElementById(elementId);
        board.innerHTML = '';
        
        for (let i = 0; i < 100; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = Math.floor(i / 10);
            cell.dataset.col = i % 10;
            cell.dataset.player = playerNum;
            cell.addEventListener('click', (e) => this.handleCellClick(e));
            board.appendChild(cell);
        }
    }

    handleCellClick(event) {
        const cell = event.target;
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        const playerNum = parseInt(cell.dataset.player);
        
        if (this.game.gamePhase === 'placement') {
            this.handlePlacementClick(row, col, playerNum);
        } else if (this.game.gamePhase === 'playing') {
            this.handleAttackClick(row, col, playerNum);
        }
    }

    handlePlacementClick(row, col, playerNum) {
        // For online games, only allow placement on own board
        if (this.game.gameMode === 'online' && playerNum !== this.game.playerNumber) {
            return;
        }
        
        // For offline games, only allow placement on current player's board
        if (this.game.gameMode !== 'online' && playerNum !== this.game.currentPlayer) {
            return;
        }
        
        if (this.game.placementShip) {
            this.game.placeShip(row, col, playerNum);
        } else {
            this.game.selectShipForPlacement();
        }
    }

    handleAttackClick(row, col, playerNum) {
        if (this.game.gameMode === 'computer') {
            if (playerNum === 2 && this.game.currentPlayer === 1) {
                this.game.makeAttack(row, col, this.game.player1, this.game.player2);
            }
        } else if (this.game.gameMode === 'online') {
            // Only allow attacks on opponent's board during your turn
            if (this.game.isMyTurn && playerNum !== this.game.playerNumber) {
                this.game.websocket.send('attack', { row, col });
            }
        } else {
            if ((playerNum === 2 && this.game.currentPlayer === 1) || 
                (playerNum === 1 && this.game.currentPlayer === 2)) {
                const attacker = this.game.currentPlayer === 1 ? this.game.player1 : this.game.player2;
                const defender = this.game.currentPlayer === 1 ? this.game.player2 : this.game.player1;
                this.game.makeAttack(row, col, attacker, defender);
            }
        }
    }

    updateBoardDisplay() {
        this.updatePlayerBoard(1);
        this.updatePlayerBoard(2);
    }

    updatePlayerBoard(playerNum) {
        const player = playerNum === 1 ? this.game.player1 : this.game.player2;
        const opponent = playerNum === 1 ? this.game.player2 : this.game.player1;
        const board = document.getElementById(`player${playerNum}-board`);
        const cells = board.querySelectorAll('.cell');
        
        cells.forEach(cell => {
            const row = parseInt(cell.dataset.row);
            const col = parseInt(cell.dataset.col);
            
            cell.className = 'cell';
            cell.textContent = '';
            
            let shouldShowShips = false;
            
            if (this.game.gameMode === 'computer') {
                shouldShowShips = (playerNum === 1);
            } else if (this.game.gameMode === 'online') {
                shouldShowShips = (playerNum === this.game.playerNumber);
            } else {
                if (this.game.gamePhase === 'placement') {
                    shouldShowShips = (playerNum === this.game.currentPlayer);
                } else if (this.game.gamePhase === 'playing') {
                    shouldShowShips = (playerNum === this.game.currentPlayer);
                }
            }
            
            if (this.game.gameMode === 'online' && this.game.gamePhase === 'playing') {
                if (playerNum !== this.game.playerNumber && !this.game.isMyTurn) {
                    cell.classList.add('disabled');
                }
            }
            
            if (shouldShowShips) {
                if (player.isShipAt(row, col)) {
                    const ship = player.findShipAt(row, col);
                    if (ship && ship.sunk) {
                        cell.classList.add('sunk');
                    } else {
                        cell.classList.add('ship');
                    }
                }
            }
            
            if (this.game.gamePhase === 'playing') {
                const attack = opponent.attacks.find(attack => attack.row === row && attack.col === col);
                if (attack) {
                    if (attack.hit) {
                        const ship = player.findShipAt(row, col);
                        if (ship && ship.sunk) {
                            cell.classList.add('sunk');
                            cell.textContent = '💀';
                        } else {
                            cell.classList.add('hit');
                            cell.textContent = '💥';
                        }
                    } else {
                        cell.classList.add('miss');
                        cell.textContent = '💧';
                    }
                }
            }
        });
    }

    // Ship list management
    createShipList() {
        const shipList = document.getElementById('ship-list');
        shipList.innerHTML = '';
        
        this.game.ships.forEach(ship => {
            const shipElement = document.createElement('div');
            shipElement.className = 'ship-item';
            shipElement.dataset.ship = ship.name;
            shipElement.dataset.size = ship.size;
            shipElement.textContent = `${this.translations[this.game.currentLanguage].ships[ship.name]} (${ship.size})`;
            shipList.appendChild(shipElement);
        });
    }

    updateShipList() {
        const shipList = document.getElementById('ship-list');
        const shipElements = shipList.querySelectorAll('.ship-item');
        
        shipElements.forEach(element => {
            const shipName = element.dataset.ship;
            const size = element.dataset.size;
            element.textContent = `${this.translations[this.game.currentLanguage].ships[shipName]} (${size})`;
        });
    }

    updateShipListDisplay() {
        const player = this.game.gameMode === 'online' 
            ? (this.game.playerNumber === 1 ? this.game.player1 : this.game.player2)
            : (this.game.currentPlayer === 1 ? this.game.player1 : this.game.player2);
            
        const shipElements = document.querySelectorAll('.ship-item');
        
        shipElements.forEach(element => {
            const shipName = element.dataset.ship;
            const placedCount = player.ships.filter(ship => ship.name === shipName).length;
            const requiredCount = this.game.ships.find(ship => ship.name === shipName).count;
            
            element.className = 'ship-item';
            if (this.game.placementShip && this.game.placementShip.name === shipName) {
                element.classList.add('active');
            } else if (placedCount >= requiredCount) {
                element.classList.add('placed');
            }
        });
    }

    // Turn indicators
    updateTurnIndicators() {
        const player1Turn = document.getElementById('player1-turn');
        const player2Turn = document.getElementById('player2-turn');
        const player1Section = document.getElementById('player1-section');
        const player2Section = document.getElementById('player2-section');
        
        if (this.game.gameMode === 'online') {
            if (this.game.isMyTurn) {
                if (this.game.playerNumber === 1) {
                    player1Turn.classList.remove('hidden');
                    player2Turn.classList.add('hidden');
                    player1Section.classList.add('current-turn');
                    player2Section.classList.remove('current-turn');
                } else {
                    player2Turn.classList.remove('hidden');
                    player1Turn.classList.add('hidden');
                    player2Section.classList.add('current-turn');
                    player1Section.classList.remove('current-turn');
                }
            } else {
                player1Turn.classList.add('hidden');
                player2Turn.classList.add('hidden');
                player1Section.classList.remove('current-turn');
                player2Section.classList.remove('current-turn');
            }
        } else {
            // Hide turn indicators for offline games
            player1Turn.classList.add('hidden');
            player2Turn.classList.add('hidden');
            player1Section.classList.remove('current-turn');
            player2Section.classList.remove('current-turn');
        }
    }

    // Statistics
    updateStats() {
        this.updatePlayerStats(1);
        this.updatePlayerStats(2);
    }

    updatePlayerStats(playerNum) {
        const player = playerNum === 1 ? this.game.player1 : this.game.player2;
        const t = this.translations[this.game.currentLanguage];
        const statsContainer = document.getElementById(`player${playerNum}-stats`);
        
        const accuracy = player.stats.shots > 0 ? Math.round((player.stats.hits / player.stats.shots) * 100) : 0;
        const shipsLeft = player.getShipsLeft();
        const currentTime = this.game.startTime ? Math.floor((Date.now() - this.game.startTime) / 1000) : 0;
        
        statsContainer.innerHTML = `
            <div class="stat-item">
                <div class="stat-value">${player.stats.hits}</div>
                <div class="stat-label">${t.hits}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${player.stats.misses}</div>
                <div class="stat-label">${t.misses}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${accuracy}%</div>
                <div class="stat-label">${t.accuracy}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${player.stats.shots}</div>
                <div class="stat-label">${t.shots}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${this.game.formatTime(currentTime)}</div>
                <div class="stat-label">${t.time}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${shipsLeft}</div>
                <div class="stat-label">${t.shipsLeft}</div>
            </div>
        `;
    }

    displayGameOverStats(winner) {
        const t = this.translations[this.game.currentLanguage];
        let winnerName;
        
        if (this.game.gameMode === 'computer') {
            winnerName = winner === 1 ? t.player1 : t.computer;
        } else if (this.game.gameMode === 'online') {
            winnerName = winner === this.game.playerNumber ? this.game.playerName : this.game.opponentName;
        } else {
            winnerName = winner === 1 ? t.player1 : t.player2;
        }
        
        document.getElementById('game-over-message').textContent = `${t.winner}: ${winnerName}`;
        
        const finalStats = document.getElementById('final-stats');
        const p1Accuracy = this.game.player1.stats.shots > 0 ? Math.round((this.game.player1.stats.hits / this.game.player1.stats.shots) * 100) : 0;
        const p2Accuracy = this.game.player2.stats.shots > 0 ? Math.round((this.game.player2.stats.hits / this.game.player2.stats.shots) * 100) : 0;
        
        let p1Name, p2Name;
        if (this.game.gameMode === 'computer') {
            p1Name = t.player1;
            p2Name = t.computer;
        } else if (this.game.gameMode === 'online') {
            p1Name = this.game.playerNumber === 1 ? this.game.playerName : this.game.opponentName;
            p2Name = this.game.playerNumber === 2 ? this.game.playerName : this.game.opponentName;
        } else {
            p1Name = t.player1;
            p2Name = t.player2;
        }
        
        finalStats.innerHTML = `
            <div class="stat-item">
                <div class="stat-value">${p1Name}</div>
                <div class="stat-label">${this.game.player1.stats.shots} ${t.shots}, ${p1Accuracy}% ${t.accuracy}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${p2Name}</div>
                <div class="stat-label">${this.game.player2.stats.shots} ${t.shots}, ${p2Accuracy}% ${t.accuracy}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${this.game.formatTime(this.game.gameTime)}</div>
                <div class="stat-label">${t.time}</div>
            </div>
        `;
        
        this.displayCumulativeStats();
    }

    displayCumulativeStats() {
        const t = this.translations[this.game.currentLanguage];
        const stats = this.game.cumulativeStats;
        const winRate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
        const avgAccuracy = stats.totalShots > 0 ? Math.round((stats.totalHits / stats.totalShots) * 100) : 0;
        
        document.getElementById('cumulative-stats').innerHTML = `
            <div class="stat-item">
                <div class="stat-value">${stats.gamesPlayed}</div>
                <div class="stat-label">${t.gamesPlayed}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${stats.gamesWon}</div>
                <div class="stat-label">${t.gamesWon}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${winRate}%</div>
                <div class="stat-label">${t.winRate}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${avgAccuracy}%</div>
                <div class="stat-label">${t.avgAccuracy}</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${this.game.formatTime(stats.totalTime)}</div>
                <div class="stat-label">${t.totalTime}</div>
            </div>
        `;
    }

    showInvalidPlacement(row, col, size, orientation) {
        const board = this.game.gameMode === 'online' 
            ? document.getElementById(`player${this.game.playerNumber}-board`)
            : document.getElementById(`player${this.game.currentPlayer}-board`);
        const cells = board.querySelectorAll('.cell');
        
        cells.forEach(cell => {
            const cellRow = parseInt(cell.dataset.row);
            const cellCol = parseInt(cell.dataset.col);
            
            for (let i = 0; i < size; i++) {
                const checkRow = orientation === 'horizontal' ? row : row + i;
                const checkCol = orientation === 'horizontal' ? col + i : col;
                
                if (cellRow === checkRow && cellCol === checkCol) {
                    cell.classList.add('invalid-placement');
                    setTimeout(() => cell.classList.remove('invalid-placement'), 1000);
                }
            }
        });
    }
}