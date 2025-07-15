class Game {
    constructor() {
        this.currentLanguage = 'en';
        this.currentTheme = 'dark';
        this.gameMode = null; // 'computer', 'player', 'online'
        this.currentPlayer = 1;
        this.gamePhase = 'setup'; // 'setup', 'placement', 'playing', 'gameover'
        
        this.player1 = new Player('Player 1');
        this.player2 = new Player('Player 2');
        
        this.ships = [
            { name: 'Carrier', size: 5, count: 1 },
            { name: 'Battleship', size: 4, count: 1 },
            { name: 'Cruiser', size: 3, count: 1 },
            { name: 'Submarine', size: 3, count: 1 },
            { name: 'Destroyer', size: 2, count: 1 }
        ];
        
        this.placementShip = null;
        this.placementOrientation = 'horizontal';
        this.soundEnabled = true;
        this.cumulativeStats = this.loadCumulativeStats();
        this.startTime = null;
        this.gameTime = 0;
        
        // Online multiplayer properties
        this.roomId = null;
        this.playerNumber = null;
        this.playerName = '';
        this.opponentName = '';
        this.isMyTurn = false;
        this.onlineGameStarted = false;
        
        // Initialize systems
        this.websocket = new WebSocketManager(this);
        this.ui = new UIManager(this);
        
        this.initializeAudio();
        this.loadThemePreference();
        this.websocket.connect();
    }

    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.sounds = {
                hit: { frequency: 800, duration: 0.2 },
                miss: { frequency: 300, duration: 0.1 },
                sunk: { frequency: 400, duration: 0.5 },
                place: { frequency: 600, duration: 0.1 },
                gameOver: { frequency: 500, duration: 0.8 }
            };
        } catch (error) {
            console.warn('Audio context not available');
            this.soundEnabled = false;
        }
    }

    playSound(type) {
        if (!this.soundEnabled || !this.audioContext) return;
        
        try {
            const sound = this.sounds[type];
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.value = sound.frequency;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + sound.duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + sound.duration);
        } catch (error) {
            console.warn('Could not play sound:', error);
        }
    }

    loadThemePreference() {
        const savedTheme = localStorage.getItem('battleship-theme') || 'dark';
        this.setTheme(savedTheme);
    }

    setTheme(theme) {
        this.currentTheme = theme;
        
        // Update theme buttons
        document.getElementById('theme-dark').classList.toggle('active', theme === 'dark');
        document.getElementById('theme-light').classList.toggle('active', theme === 'light');
        document.getElementById('theme-ocean').classList.toggle('active', theme === 'ocean');
        
        // Apply theme to body
        document.body.className = theme === 'dark' ? '' : `theme-${theme}`;
        
        // Save theme preference
        localStorage.setItem('battleship-theme', theme);
    }

    // Game mode methods
    startGameMode(mode) {
        this.gameMode = mode;
        this.gamePhase = 'placement';
        this.currentPlayer = 1;
        
        this.ui.showGameArea();
        this.ui.createBoards();
        this.ui.createShipList();
        
        if (mode === 'computer') {
            this.autoPlaceShips(this.player2);
        }
    }

    startOnlineMode() {
        if (!this.websocket.isConnected) {
            this.ui.showConnectionError('Not connected to server. Please check your internet connection.');
            return;
        }
        
        this.ui.showOnlineSetup();
    }

    // Ship placement methods
    canPlaceShip(row, col, size, orientation, player) {
        for (let i = 0; i < size; i++) {
            const checkRow = orientation === 'horizontal' ? row : row + i;
            const checkCol = orientation === 'horizontal' ? col + i : col;
            
            if (checkRow >= 10 || checkCol >= 10 || checkRow < 0 || checkCol < 0) {
                return false;
            }
            
            if (player.isShipAt(checkRow, checkCol)) {
                return false;
            }
        }
        return true;
    }

    placeShip(row, col, playerNum) {
        const player = this.gameMode === 'online' 
            ? (this.playerNumber === 1 ? this.player1 : this.player2)
            : (playerNum === 1 ? this.player1 : this.player2);
            
        const ship = { ...this.placementShip };
        
        if (this.canPlaceShip(row, col, ship.size, this.placementOrientation, player)) {
            ship.row = row;
            ship.col = col;
            ship.orientation = this.placementOrientation;
            ship.hits = 0;
            
            player.addShip(ship);
            this.playSound('place');
            
            // For online games, send ship placement to server
            if (this.gameMode === 'online') {
                this.websocket.send('place_ship', { ship });
            }
            
            this.ui.updateBoardDisplay();
            this.ui.updateShipListDisplay();
            
            // Check if all ships are placed
            if (player.getAllShipsPlaced(this.ships)) {
                this.placementShip = null;
                this.handleAllShipsPlaced();
            } else {
                this.selectShipForPlacement();
            }
        } else {
            this.ui.showInvalidPlacement(row, col, ship.size, this.placementOrientation);
        }
    }

    handleAllShipsPlaced() {
        if (this.gameMode === 'computer' || 
            (this.gameMode === 'online') ||
            (this.gameMode === 'player' && this.currentPlayer === 2)) {
            
            if (this.gameMode === 'online') {
                // Wait for server to start the game
                this.ui.hideShipPlacement();
            } else {
                this.startGamePlay();
            }
        } else if (this.gameMode === 'player') {
            this.switchToNextPlayerPlacement();
        }
    }

    selectShipForPlacement() {
        const currentPlayer = this.gameMode === 'online' 
            ? (this.playerNumber === 1 ? this.player1 : this.player2)
            : (this.currentPlayer === 1 ? this.player1 : this.player2);
            
        const availableShips = this.ships.filter(ship => 
            currentPlayer.ships.filter(s => s.name === ship.name).length < ship.count
        );
        
        if (availableShips.length > 0) {
            this.placementShip = availableShips[0];
            this.ui.updateShipListDisplay();
        }
    }

    autoPlaceShips(player = null) {
        const targetPlayer = player || 
            (this.gameMode === 'online' 
                ? (this.playerNumber === 1 ? this.player1 : this.player2)
                : (this.currentPlayer === 1 ? this.player1 : this.player2));
                
        targetPlayer.clearShips();
        
        this.ships.forEach(shipType => {
            for (let count = 0; count < shipType.count; count++) {
                let placed = false;
                let attempts = 0;
                
                while (!placed && attempts < 100) {
                    const row = Math.floor(Math.random() * 10);
                    const col = Math.floor(Math.random() * 10);
                    const orientation = Math.random() < 0.5 ? 'horizontal' : 'vertical';
                    
                    if (this.canPlaceShip(row, col, shipType.size, orientation, targetPlayer)) {
                        const ship = {
                            name: shipType.name,
                            size: shipType.size,
                            row: row,
                            col: col,
                            orientation: orientation,
                            hits: 0
                        };
                        targetPlayer.addShip(ship);
                        
                        // For online games, send each ship placement to server
                        if (this.gameMode === 'online' && !player) {
                            this.websocket.send('place_ship', { ship });
                        }
                        
                        placed = true;
                    }
                    attempts++;
                }
            }
        });
        
        this.ui.updateBoardDisplay();
        this.ui.updateShipListDisplay();
        
        if (!player) {
            if (targetPlayer.getAllShipsPlaced(this.ships)) {
                this.handleAllShipsPlaced();
            }
        }
    }

    rotateShip() {
        this.placementOrientation = this.placementOrientation === 'horizontal' ? 'vertical' : 'horizontal';
    }

    clearShips() {
        const player = this.gameMode === 'online' 
            ? (this.playerNumber === 1 ? this.player1 : this.player2)
            : (this.currentPlayer === 1 ? this.player1 : this.player2);
            
        player.clearShips();
        this.placementShip = null;
        this.ui.updateBoardDisplay();
        this.ui.updateShipListDisplay();
    }

    switchToNextPlayerPlacement() {
        this.currentPlayer = 2;
        this.placementShip = null;
        this.ui.updateBoardDisplay();
        this.ui.showTransitionScreen();
    }

    startGamePlay() {
        if (this.player1.getAllShipsPlaced(this.ships) && 
            (this.gameMode === 'computer' || this.player2.getAllShipsPlaced(this.ships))) {
            this.gamePhase = 'playing';
            this.startTime = Date.now();
            this.ui.hideShipPlacement();
            this.ui.updateBoardDisplay();
            this.ui.updateTurnIndicators();
        }
    }

    // Attack methods
    makeAttack(row, col, attacker, defender) {
        if (attacker.hasAttackedPosition(row, col)) {
            return;
        }
        
        const hit = defender.isShipAt(row, col);
        attacker.addAttack(row, col, hit);
        
        if (hit) {
            this.playSound('hit');
            
            const hitShip = defender.findShipAt(row, col);
            if (hitShip) {
                hitShip.hits++;
                if (hitShip.hits >= hitShip.size) {
                    this.playSound('sunk');
                    hitShip.sunk = true;
                }
            }
        } else {
            this.playSound('miss');
        }
        
        this.ui.updateBoardDisplay();
        this.ui.updateStats();
        
        if (this.checkGameOver()) {
            this.endGame();
        } else {
            this.switchTurn();
        }
    }

    checkGameOver() {
        return this.player1.allShipsSunk() || this.player2.allShipsSunk();
    }

    switchTurn() {
        if (this.gameMode === 'computer') {
            if (this.currentPlayer === 1) {
                this.currentPlayer = 2;
                setTimeout(() => this.makeComputerMove(), 1000);
            } else {
                this.currentPlayer = 1;
            }
        } else if (this.gameMode === 'player') {
            this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
            this.ui.updateBoardDisplay();
            this.ui.showTransitionScreen();
        }
    }

    makeComputerMove() {
        let row, col;
        let attempts = 0;
        
        do {
            row = Math.floor(Math.random() * 10);
            col = Math.floor(Math.random() * 10);
            attempts++;
        } while (this.player2.hasAttackedPosition(row, col) && attempts < 100);
        
        this.makeAttack(row, col, this.player2, this.player1);
    }

    endGame() {
        this.gamePhase = 'gameover';
        this.gameTime = this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0;
        this.playSound('gameOver');
        
        const winner = this.player1.allShipsSunk() ? 2 : 1;
        this.updateCumulativeStats(winner);
        
        this.ui.showGameOver(winner);
    }

    // Online game handlers
    handleRoomCreated(data) {
        this.roomId = data.room_id;
        this.playerNumber = data.player_number;
        this.ui.handleRoomCreated(data);
    }

    handleRoomJoined(data) {
        this.roomId = data.room_id;
        this.playerNumber = data.player_number;
        this.ui.hideOnlineSetup();
        this.startOnlineGame();
    }

    handlePlayerJoined(data) {
        if (data.players_count === 2) {
            this.ui.hideOnlineSetup();
            this.startOnlineGame();
        }
    }

    startOnlineGame() {
        this.gameMode = 'online';
        this.gamePhase = 'placement';
        this.currentPlayer = this.playerNumber;
        
        this.ui.showGameArea();
        this.ui.createBoards();
        this.ui.createShipList();
    }

    handleOnlineGameStart(data) {
        this.onlineGameStarted = true;
        this.isMyTurn = (data.current_turn === this.playerNumber);
        this.gamePhase = 'playing';
        this.startTime = Date.now();
        
        this.ui.hideShipPlacement();
        this.ui.updateTurnIndicators();
        this.ui.updateBoardDisplay();
    }

    handleAttackResult(message) {
        const data = message.data;
        const row = data.row;
        const col = data.col;
        const hit = data.hit;
        const attacker = data.attacker;
        
        const attackingPlayer = attacker === this.playerNumber ? 
            (this.playerNumber === 1 ? this.player1 : this.player2) :
            (this.playerNumber === 1 ? this.player2 : this.player1);
            
        const defendingPlayer = attacker === this.playerNumber ?
            (this.playerNumber === 1 ? this.player2 : this.player1) :
            (this.playerNumber === 1 ? this.player1 : this.player2);
        
        attackingPlayer.addAttack(row, col, hit);
        
        if (hit) {
            this.playSound('hit');
            
            if (message.type === 'sunk' && data.ship) {
                const sunkShip = defendingPlayer.ships.find(ship => 
                    ship.name === data.ship.name && 
                    ship.row === data.ship.row && 
                    ship.col === data.ship.col
                );
                if (sunkShip) {
                    sunkShip.hits = sunkShip.size;
                    sunkShip.sunk = true;
                    this.playSound('sunk');
                }
            }
        } else {
            this.playSound('miss');
        }
        
        if (data.next_turn) {
            this.isMyTurn = (data.next_turn === this.playerNumber);
        }
        
        this.ui.updateBoardDisplay();
        this.ui.updateStats();
        this.ui.updateTurnIndicators();
    }

    handleGameWin(data) {
        this.gamePhase = 'gameover';
        this.gameTime = this.startTime ? Math.floor((Date.now() - this.startTime) / 1000) : 0;
        this.playSound('gameOver');
        
        const winner = data.winner;
        const isPlayerWinner = winner === this.playerNumber;
        
        if (isPlayerWinner) {
            this.updateCumulativeStats(this.playerNumber);
        }
        
        this.ui.showGameOver(winner);
    }

    handleShipPlaced(data) {
        console.log('Ship placed confirmation:', data);
    }

    handleError(data) {
        alert(data.message);
    }

    // Statistics methods
    updateCumulativeStats(winner) {
        this.cumulativeStats.gamesPlayed++;
        if (winner === 1) this.cumulativeStats.gamesWon++;
        this.cumulativeStats.totalHits += this.player1.stats.hits;
        this.cumulativeStats.totalShots += this.player1.stats.shots;
        this.cumulativeStats.totalTime += this.gameTime;
        
        this.saveCumulativeStats();
    }

    loadCumulativeStats() {
        const saved = localStorage.getItem('battleship-cumulative-stats');
        return saved ? JSON.parse(saved) : {
            gamesPlayed: 0,
            gamesWon: 0,
            totalHits: 0,
            totalShots: 0,
            totalTime: 0
        };
    }

    saveCumulativeStats() {
        localStorage.setItem('battleship-cumulative-stats', JSON.stringify(this.cumulativeStats));
    }

    // Save/Load methods
    saveGame() {
        const gameState = {
            gameMode: this.gameMode,
            currentPlayer: this.currentPlayer,
            gamePhase: this.gamePhase,
            player1: this.player1,
            player2: this.player2,
            placementShip: this.placementShip,
            placementOrientation: this.placementOrientation,
            startTime: this.startTime,
            gameTime: this.gameTime,
            currentLanguage: this.currentLanguage,
            currentTheme: this.currentTheme,
            roomId: this.roomId,
            playerNumber: this.playerNumber,
            playerName: this.playerName,
            opponentName: this.opponentName,
            isMyTurn: this.isMyTurn,
            onlineGameStarted: this.onlineGameStarted
        };
        
        const dataStr = JSON.stringify(gameState, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `battleship-save-${new Date().toISOString().slice(0, 19)}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
    }

    loadGame() {
        if (this.gameMode === 'online') {
            alert('Cannot load saved games during online play');
            return;
        }
        document.getElementById('file-input').click();
    }

    handleFileLoad(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const gameState = JSON.parse(e.target.result);
                
                if (gameState.gameMode === 'online' && !this.websocket.isConnected) {
                    alert('Cannot load online game save - not connected to server');
                    return;
                }
                
                this.restoreGameState(gameState);
            } catch (error) {
                alert('Invalid save file format');
            }
        };
        reader.readAsText(file);
    }

    restoreGameState(gameState) {
        this.ui.hideOnlineSetup();
        
        this.gameMode = gameState.gameMode;
        this.currentPlayer = gameState.currentPlayer;
        this.gamePhase = gameState.gamePhase;
        this.player1 = Object.assign(new Player('Player 1'), gameState.player1);
        this.player2 = Object.assign(new Player('Player 2'), gameState.player2);
        this.placementShip = gameState.placementShip;
        this.placementOrientation = gameState.placementOrientation;
        this.startTime = gameState.startTime;
        this.gameTime = gameState.gameTime;
        this.currentLanguage = gameState.currentLanguage;
        this.currentTheme = gameState.currentTheme || 'dark';
        
        if (gameState.gameMode === 'online') {
            this.roomId = gameState.roomId;
            this.playerNumber = gameState.playerNumber;
            this.playerName = gameState.playerName;
            this.opponentName = gameState.opponentName;
            this.isMyTurn = gameState.isMyTurn;
            this.onlineGameStarted = gameState.onlineGameStarted;
        }
        
        this.ui.setLanguage(this.currentLanguage);
        this.setTheme(this.currentTheme);
        
        this.ui.showGameArea();
        
        if (this.gamePhase === 'placement') {
            this.ui.showShipPlacement();
        } else {
            this.ui.hideShipPlacement();
        }
        
        if (this.gamePhase === 'gameover') {
            this.ui.showGameOver();
        }
        
        this.ui.createBoards();
        this.ui.createShipList();
        this.ui.updateBoardDisplay();
        this.ui.updateShipListDisplay();
        this.ui.updateStats();
        this.ui.updateTurnIndicators();
        this.ui.updateLanguageDisplay();
    }

    newGame() {
        if (this.gameMode === 'online' && this.websocket) {
            this.roomId = null;
            this.playerNumber = null;
            this.playerName = '';
            this.opponentName = '';
            this.isMyTurn = false;
            this.onlineGameStarted = false;
        }
        
        this.gameMode = null;
        this.currentPlayer = 1;
        this.gamePhase = 'setup';
        this.player1 = new Player('Player 1');
        this.player2 = new Player('Player 2');
        this.placementShip = null;
        this.placementOrientation = 'horizontal';
        this.startTime = null;
        this.gameTime = 0;
        
        this.ui.showGameSetup();
        this.ui.clearInputs();
        this.ui.updateLanguageDisplay();
        this.ui.updateTurnIndicators();
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}