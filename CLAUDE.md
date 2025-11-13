# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Battleship game implementation with three game modes:
1. **vs Computer** - Single player against AI with 3 difficulty levels (easy, medium, hard)
2. **vs Player** - Local multiplayer (hot-seat style)
3. **Online Multiplayer** - Real-time multiplayer via WebSocket

**Technology Stack:**
- Backend: Go with Gorilla WebSocket and Mux router
- Frontend: Vanilla JavaScript (no frameworks)
- Communication: WebSocket for real-time multiplayer

## Development Commands

### Build and Run
```bash
# Build the Go server
go build -o main main.go

# Run the server (HTTP mode)
./main

# Run the server (HTTPS mode - requires certs in root or certs/ directory)
TLS_CERT_FILE=certs/server.crt TLS_KEY_FILE=certs/server.key ./main
```

### Testing
```bash
# Test WebSocket connection
curl http://localhost:8080/health

# Test HTTPS WebSocket (if TLS enabled)
curl https://localhost:8443/health
```

### Deployment
The project includes a systemd service file (`battleship.service`) for Linux deployment:
```bash
# Install service
sudo cp battleship.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable battleship
sudo systemctl start battleship
```

## Architecture

### Backend Architecture (main.go)

**Core Components:**
- `GameManager`: Singleton managing all game rooms and player connections
- `GameRoom`: Represents a game session with 2 players, tracks game state and turn management
- `Player`: Represents a connected player with WebSocket connection, ships, attacks, and stats

**Key Design Patterns:**
- Uses `sync.RWMutex` for thread-safe access to shared game state
- WebSocket-based pub/sub for real-time updates
- Message-based communication with type constants (e.g., `MsgAttack`, `MsgPlaceShip`)

**Server Configuration:**
- HTTP on port 8080 (fallback if no TLS certs)
- HTTPS on port 8443 (if TLS certs exist)
- Automatic TLS detection based on certificate file presence
- Full CORS support for cross-origin WebSocket connections

### Frontend Architecture

**Main Classes:**
1. **Game** (game.js) - Main controller coordinating all game logic, owns:
   - AI instance for computer opponent
   - WebSocket manager for online play
   - UI manager for view updates
   - Both Player instances

2. **BattleshipAI** (game.js) - Sophisticated AI with 3 difficulty levels:
   - Easy: Random attacks
   - Medium: Checkerboard hunt pattern + target mode
   - Hard: Probability map-based strategy with optimal ship placement

3. **Player** (player.js) - Minimal data class for ship and attack tracking

4. **UIManager** (ui.js) - Handles all DOM updates, multi-language support (EN/DE), themes

5. **WebSocketManager** (websocket.js) - Manages WebSocket lifecycle and reconnection

**State Management:**
- `gamePhase`: 'setup' → 'placement' → 'playing' → 'gameover'
- `gameMode`: 'computer' | 'player' | 'online'
- Game state stored in main Game instance, synchronized via WebSocket for online play

**Key Interaction Flows:**
- Ship placement: User clicks board → Game.placeShip() → validates → updates UI and sends to server (online mode)
- Attack: Click opponent board → Game.makeAttack() (offline) OR WebSocket.send('attack') (online) → Game.handleAttackResult()
- AI Turn: Game.makeComputerMove() → AI.makeMove() → returns [row, col] → processAttack → AI.handleAttackResult()

### WebSocket Protocol

**Client → Server Messages:**
- `create_room`: Create new game room
- `join_room`: Join existing room with room_id
- `place_ship`: Place ship with position/orientation
- `attack`: Attack position {row, col}

**Server → Client Messages:**
- `player_join`: Player joined room
- `game_start`: Both players ready, game begins
- `hit`/`miss`/`sunk`: Attack results
- `win`: Game over with winner
- `error`: Error occurred

**Connection Management:**
- Auto-reconnect with exponential backoff (max 5 attempts)
- Connection status indicator in UI
- Graceful degradation if server unavailable

## Important Implementation Details

### AI System
The AI uses a state machine with hunt/target modes:
- **Hunt mode**: Uses probability maps (hard) or patterns (medium) to find ships
- **Target mode**: After hit, systematically attacks adjacent cells
- Ship placement varies by difficulty (random edges for easy, probability-based clustering for hard)

### Game State Synchronization
- Local games: State fully managed client-side
- Online games: Server is source of truth, broadcasts state to both clients
- Server validates all moves (turn order, attack positions, ship placement)

### Ship Placement Validation
Both client and server validate:
- Ships within 10x10 grid bounds
- No overlapping ships
- Correct ship counts (Carrier=5, Battleship=4, Cruiser=3, Submarine=3, Destroyer=2)

### Save/Load System
- Client-side save to JSON file
- Saves complete game state including AI difficulty, player stats, timer
- Online games cannot be loaded (room IDs are session-specific)

## Code Style Guidelines

### Go Backend
- Use mutex locks for all shared state access
- Defer unlock immediately after lock
- Log all connection events and errors
- Return errors for invalid operations (don't panic)

### JavaScript Frontend
- Classes for major components
- Arrow functions for event handlers
- Use dataset attributes for cell metadata
- Maintain single source of truth in Game instance

## Common Tasks

### Adding New Ship Type
1. Update `ships` array in Game constructor (game.js)
2. Add translation in UIManager.translations (ui.js)
3. Server validates count automatically

### Adding AI Difficulty Level
1. Add case in `BattleshipAI.makeMove()` (game.js)
2. Implement move logic method
3. Add UI button in index.html and update translations

### Adding New WebSocket Message Type
1. Define constant in main.go
2. Add handler in `handleMessage()` function
3. Add client handler in `WebSocketManager.handleMessage()` (websocket.js)
