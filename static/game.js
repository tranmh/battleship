// Enhanced BattleshipAI class
class BattleshipAI {
    constructor(game, difficulty = 'medium') {
        this.game = game;
        this.difficulty = difficulty; // 'easy', 'medium', 'hard'
        this.mode = 'hunt'; // 'hunt' or 'target'
        this.targetQueue = [];
        this.lastHit = null;
        this.hitDirection = null;
        this.possibleDirections = ['up', 'down', 'left', 'right'];
        this.probabilityMap = this.initializeProbabilityMap();
        this.shipsSunk = [];
    }

    initializeProbabilityMap() {
        return Array(10).fill().map(() => Array(10).fill(0));
    }

    // Main AI move selection
    makeMove() {
        let row, col;
        
        switch (this.difficulty) {
            case 'easy':
                [row, col] = this.makeEasyMove();
                break;
            case 'medium':
                [row, col] = this.makeMediumMove();
                break;
            case 'hard':
                [row, col] = this.makeHardMove();
                break;
        }
        
        return [row, col];
    }

    // Easy AI: Random with basic improvements
    makeEasyMove() {
        let row, col;
        let attempts = 0;
        
        do {
            row = Math.floor(Math.random() * 10);
            col = Math.floor(Math.random() * 10);
            attempts++;
        } while (this.game.player2.hasAttackedPosition(row, col) && attempts < 100);
        
        return [row, col];
    }

    // Medium AI: Hunt and target with patterns
    makeMediumMove() {
        if (this.mode === 'target' && this.targetQueue.length > 0) {
            return this.targetQueue.shift();
        }
        
        // Use checkerboard pattern for hunting
        const checkerboardMoves = this.getCheckerboardMoves();
        if (checkerboardMoves.length > 0) {
            const randomIndex = Math.floor(Math.random() * checkerboardMoves.length);
            return checkerboardMoves[randomIndex];
        }
        
        // Fallback to random
        return this.makeEasyMove();
    }

    // Hard AI: Probability-based with advanced strategy
    makeHardMove() {
        this.updateProbabilityMap();
        
        if (this.mode === 'target' && this.targetQueue.length > 0) {
            return this.targetQueue.shift();
        }
        
        // Find highest probability square
        let maxProb = 0;
        let bestMoves = [];
        
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                if (!this.game.player2.hasAttackedPosition(row, col)) {
                    const prob = this.probabilityMap[row][col];
                    if (prob > maxProb) {
                        maxProb = prob;
                        bestMoves = [[row, col]];
                    } else if (prob === maxProb) {
                        bestMoves.push([row, col]);
                    }
                }
            }
        }
        
        if (bestMoves.length > 0) {
            const randomIndex = Math.floor(Math.random() * bestMoves.length);
            return bestMoves[randomIndex];
        }
        
        return this.makeEasyMove();
    }

    // Handle attack result
    handleAttackResult(row, col, hit, sunk, sunkShip) {
        if (hit) {
            this.lastHit = [row, col];
            
            if (sunk) {
                this.handleShipSunk(sunkShip);
            } else {
                this.switchToTargetMode(row, col);
            }
        } else {
            this.handleMiss(row, col);
        }
    }

    switchToTargetMode(row, col) {
        this.mode = 'target';
        this.addAdjacentTargets(row, col);
    }

    addAdjacentTargets(row, col) {
        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1] // up, down, left, right
        ];
        
        directions.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            
            if (this.isValidPosition(newRow, newCol) && 
                !this.game.player2.hasAttackedPosition(newRow, newCol)) {
                this.targetQueue.push([newRow, newCol]);
            }
        });
    }

    handleShipSunk(sunkShip) {
        this.mode = 'hunt';
        this.targetQueue = [];
        this.lastHit = null;
        this.hitDirection = null;
        this.shipsSunk.push(sunkShip);
        
        // For hard difficulty, update probability map
        if (this.difficulty === 'hard') {
            this.updateProbabilityAfterSink(sunkShip);
        }
    }

    handleMiss(row, col) {
        if (this.mode === 'target' && this.hitDirection) {
            // If we were following a direction and missed, try opposite direction
            this.reverseDirection();
        }
    }

    // Probability map updates for hard AI
    updateProbabilityMap() {
        this.probabilityMap = this.initializeProbabilityMap();
        
        // Get remaining ships
        const remainingShips = this.getRemainingShips();
        
        // Calculate probability for each position
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                if (!this.game.player2.hasAttackedPosition(row, col)) {
                    this.probabilityMap[row][col] = this.calculatePositionProbability(row, col, remainingShips);
                }
            }
        }
    }

    calculatePositionProbability(row, col, remainingShips) {
        let probability = 0;
        
        remainingShips.forEach(ship => {
            // Check horizontal placement
            if (this.canPlaceShipAt(row, col, ship.size, 'horizontal')) {
                probability += 1;
            }
            
            // Check vertical placement
            if (this.canPlaceShipAt(row, col, ship.size, 'vertical')) {
                probability += 1;
            }
        });
        
        return probability;
    }

    canPlaceShipAt(row, col, size, orientation) {
        for (let i = 0; i < size; i++) {
            const checkRow = orientation === 'horizontal' ? row : row + i;
            const checkCol = orientation === 'horizontal' ? col + i : col;
            
            if (!this.isValidPosition(checkRow, checkCol)) {
                return false;
            }
            
            // Check if position was already hit and no ship was there
            if (this.game.player2.hasAttackedPosition(checkRow, checkCol)) {
                const attack = this.game.player2.attacks.find(a => a.row === checkRow && a.col === checkCol);
                if (attack && !attack.hit) {
                    return false;
                }
            }
        }
        return true;
    }

    getRemainingShips() {
        const allShips = [
            { name: 'Carrier', size: 5 },
            { name: 'Battleship', size: 4 },
            { name: 'Cruiser', size: 3 },
            { name: 'Submarine', size: 3 },
            { name: 'Destroyer', size: 2 }
        ];
        
        return allShips.filter(ship => 
            !this.shipsSunk.some(sunk => sunk.name === ship.name)
        );
    }

    // Checkerboard pattern for medium AI
    getCheckerboardMoves() {
        const moves = [];
        
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                // Checkerboard pattern: only target squares where (row + col) is even
                if ((row + col) % 2 === 0 && 
                    !this.game.player2.hasAttackedPosition(row, col)) {
                    moves.push([row, col]);
                }
            }
        }
        
        return moves;
    }

    // Smart ship placement for AI
    placeShipsIntelligently() {
        const player = this.game.player2;
        player.clearShips();
        
        this.game.ships.forEach(shipType => {
            for (let count = 0; count < shipType.count; count++) {
                let placed = false;
                let attempts = 0;
                
                while (!placed && attempts < 100) {
                    const placement = this.getSmartPlacement(shipType.size);
                    
                    if (this.game.canPlaceShip(placement.row, placement.col, shipType.size, placement.orientation, player)) {
                        const ship = {
                            name: shipType.name,
                            size: shipType.size,
                            row: placement.row,
                            col: placement.col,
                            orientation: placement.orientation,
                            hits: 0
                        };
                        player.addShip(ship);
                        placed = true;
                    }
                    attempts++;
                }
            }
        });
    }

    getSmartPlacement(size) {
        let row, col, orientation;
        
        if (this.difficulty === 'easy') {
            // Random placement with slight edge avoidance
            row = Math.floor(Math.random() * 8) + 1;
            col = Math.floor(Math.random() * 8) + 1;
            orientation = Math.random() < 0.5 ? 'horizontal' : 'vertical';
        } else if (this.difficulty === 'medium') {
            // Avoid edges and corners more
            row = Math.floor(Math.random() * 6) + 2;
            col = Math.floor(Math.random() * 6) + 2;
            orientation = Math.random() < 0.5 ? 'horizontal' : 'vertical';
        } else { // hard
            // Use probability-based placement
            const placement = this.getBestPlacement(size);
            row = placement.row;
            col = placement.col;
            orientation = placement.orientation;
        }
        
        return { row, col, orientation };
    }

    getBestPlacement(size) {
        const placements = [];
        
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                ['horizontal', 'vertical'].forEach(orientation => {
                    if (this.game.canPlaceShip(row, col, size, orientation, this.game.player2)) {
                        const score = this.evaluatePlacement(row, col, size, orientation);
                        placements.push({ row, col, orientation, score });
                    }
                });
            }
        }
        
        placements.sort((a, b) => b.score - a.score);
        
        // Add some randomness to top 20% of placements
        const topPlacements = placements.slice(0, Math.max(1, Math.floor(placements.length * 0.2)));
        return topPlacements[Math.floor(Math.random() * topPlacements.length)];
    }

    evaluatePlacement(row, col, size, orientation) {
        let score = 0;
        
        // Prefer center positions
        const centerRow = 4.5;
        const centerCol = 4.5;
        const distanceFromCenter = Math.sqrt(
            Math.pow(row - centerRow, 2) + Math.pow(col - centerCol, 2)
        );
        score += (7 - distanceFromCenter) * 10;
        
        // Avoid edges
        if (row === 0 || row === 9 || col === 0 || col === 9) {
            score -= 50;
        }
        
        // Prefer spacing from other ships
        score += this.calculateSpacingScore(row, col, size, orientation);
        
        return score;
    }

    calculateSpacingScore(row, col, size, orientation) {
        let spacingScore = 0;
        
        // Check distance to existing ships
        this.game.player2.ships.forEach(ship => {
            const distance = this.calculateShipDistance(row, col, size, orientation, ship);
            spacingScore += Math.min(distance, 3) * 10;
        });
        
        return spacingScore;
    }

    calculateShipDistance(row1, col1, size1, orientation1, ship2) {
        let minDistance = Infinity;
        
        // Get all positions of first ship
        const positions1 = [];
        for (let i = 0; i < size1; i++) {
            const r = orientation1 === 'horizontal' ? row1 : row1 + i;
            const c = orientation1 === 'horizontal' ? col1 + i : col1;
            positions1.push([r, c]);
        }
        
        // Get all positions of second ship
        const positions2 = [];
        for (let i = 0; i < ship2.size; i++) {
            const r = ship2.orientation === 'horizontal' ? ship2.row : ship2.row + i;
            const c = ship2.orientation === 'horizontal' ? ship2.col + i : ship2.col;
            positions2.push([r, c]);
        }
        
        // Find minimum distance between any two positions
        positions1.forEach(([r1, c1]) => {
            positions2.forEach(([r2, c2]) => {
                const distance = Math.abs(r1 - r2) + Math.abs(c1 - c2);
                minDistance = Math.min(minDistance, distance);
            });
        });
        
        return minDistance;
    }

    // Utility methods
    isValidPosition(row, col) {
        return row >= 0 && row < 10 && col >= 0 && col < 10;
    }

    reverseDirection() {
        if (this.lastHit) {
            const [row, col] = this.lastHit;
            this.targetQueue = [];
            this.addAdjacentTargets(row, col);
        }
    }

    updateProbabilityAfterSink(sunkShip) {
        // Remove probability from positions around sunk ship
        for (let i = 0; i < sunkShip.size; i++) {
            const row = sunkShip.orientation === 'horizontal' ? sunkShip.row : sunkShip.row + i;
            const col = sunkShip.orientation === 'horizontal' ? sunkShip.col + i : sunkShip.col;
            
            // Clear adjacent positions
            const adjacent = [
                [row-1, col-1], [row-1, col], [row-1, col+1],
                [row, col-1], [row, col+1],
                [row+1, col-1], [row+1, col], [row+1, col+1]
            ];
            
            adjacent.forEach(([r, c]) => {
                if (this.isValidPosition(r, c)) {
                    this.probabilityMap[r][c] = 0;
                }
            });
        }
    }

    // Reset for new game
    reset() {
        this.mode = 'hunt';
        this.targetQueue = [];
        this.lastHit = null;
        this.hitDirection = null;
        this.probabilityMap = this.initializeProbabilityMap();
        this.shipsSunk = [];
    }

    // Set difficulty
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.reset();
    }
}

// Enhanced Game class with AI integration
class Game {
    constructor() {
        this.currentLanguage = 'en';
        this.currentTheme = 'dark';
        this.gameMode = null; // 'computer', 'player', 'online'
        this.currentPlayer = 1;
        this.gamePhase = 'setup'; // 'setup', 'placement', 'playing', 'gameover'
        this.difficulty = 'medium'; // AI difficulty: 'easy', 'medium', 'hard'
        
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
        
        // Initialize AI
        this.ai = new BattleshipAI(this, this.difficulty);
        
        // Initialize systems
        this.websocket = new WebSocketManager(this);
        this.ui = new UIManager(this);
        
        this.initializeAudio();
        this.loadThemePreference();
        this.websocket.connect();
    }

    // Add difficulty management
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.ai.setDifficulty(difficulty);
        this.ui.updateDifficultyDisplay();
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
            // Reset and use intelligent AI ship placement
            this.ai.reset();
            this.ai.placeShipsIntelligently();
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

    // Enhanced computer move with AI
    makeComputerMove() {
        const [row, col] = this.ai.makeMove();
        
        if (this.player2.hasAttackedPosition(row, col)) {
            // Fallback to random if AI fails
            let fallbackRow, fallbackCol;
            let attempts = 0;
            
            do {
                fallbackRow = Math.floor(Math.random() * 10);
                fallbackCol = Math.floor(Math.random() * 10);
                attempts++;
            } while (this.player2.hasAttackedPosition(fallbackRow, fallbackCol) && attempts < 100);
            
            this.makeComputerMoveWithCoords(fallbackRow, fallbackCol);
            return;
        }
        
        this.makeComputerMoveWithCoords(row, col);
    }

    makeComputerMoveWithCoords(row, col) {
        const hit = this.player1.isShipAt(row, col);
        let sunk = false;
        let sunkShip = null;
        
        if (hit) {
            const hitShip = this.player1.findShipAt(row, col);
            if (hitShip) {
                hitShip.hits++;
                if (hitShip.hits >= hitShip.size) {
                    sunk = true;
                    sunkShip = hitShip;
                    hitShip.sunk = true;
                }
            }
        }
        
        // Update AI with result
        this.ai.handleAttackResult(row, col, hit, sunk, sunkShip);
        
        // Make the actual attack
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
            difficulty: this.difficulty,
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
        this.difficulty = gameState.difficulty || 'medium';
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
        
        // Restore AI state
        if (gameState.gameMode === 'computer') {
            this.ai.setDifficulty(this.difficulty);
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
        this.ui.updateDifficultyDisplay();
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
        
        // Reset AI
        this.ai.reset();
        
        this.ui.showGameSetup();
        this.ui.clearInputs();
        this.ui.updateLanguageDisplay();
        this.ui.updateTurnIndicators();
        this.ui.updateDifficultyDisplay();
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}