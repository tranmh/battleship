# Battleship Game

A feature-rich web-based Battleship game with single-player AI, local multiplayer, and real-time online multiplayer modes.

## Features

- **Three Game Modes:**
  - 🤖 **vs Computer** - Play against AI with three difficulty levels
  - 👥 **vs Player** - Local hot-seat multiplayer
  - 🌐 **Online Multiplayer** - Real-time WebSocket-based multiplayer

- **Advanced AI Opponent:**
  - **Easy:** Random attack strategy
  - **Medium:** Checkerboard hunt pattern with target mode
  - **Hard:** Probability map-based strategy with optimal placement

- **Modern Features:**
  - Multi-language support (English/German)
  - Theme customization
  - Save/load game functionality
  - Responsive UI with real-time updates
  - Game statistics and timer

## Technology Stack

**Backend:**
- Go 1.x
- Gorilla WebSocket
- Gorilla Mux router
- Native HTTP/HTTPS server

**Frontend:**
- Vanilla JavaScript (no frameworks)
- HTML5/CSS3
- WebSocket API

## Getting Started

### Prerequisites

- Go 1.16 or higher
- Modern web browser with WebSocket support

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd battleship
```

2. Install Go dependencies:
```bash
go mod download
```

### Running the Server

**HTTP Mode (Development):**
```bash
go build -o main main.go
./main
```
The server will start on `http://localhost:8080`

**HTTPS Mode (Production):**
```bash
# Place TLS certificates in root or certs/ directory
TLS_CERT_FILE=certs/server.crt TLS_KEY_FILE=certs/server.key ./main
```
The server will start on `https://localhost:8443`

### Accessing the Game

Open your browser and navigate to:
- HTTP: `http://localhost:8080`
- HTTPS: `https://localhost:8443`

## Game Modes

### vs Computer
Play against an AI opponent with adjustable difficulty:
- **Easy:** Good for beginners, uses random attack patterns
- **Medium:** Moderate challenge with smart hunt mode
- **Hard:** Advanced probability-based strategy

### vs Player (Local)
Hot-seat multiplayer where two players take turns on the same device.

### Online Multiplayer
Real-time multiplayer over WebSocket:
1. Player 1 creates a room and shares the Room ID
2. Player 2 joins using the Room ID
3. Both players place ships
4. Game begins when both are ready

## Project Structure

```
battleship/
├── main.go              # Go backend server
├── battleship.service   # Systemd service file
├── certs/               # TLS certificates (if using HTTPS)
├── static/
│   ├── index.html       # Main HTML file
│   ├── css/
│   │   └── styles.css   # Game styles
│   └── js/
│       ├── game.js      # Main game controller and AI
│       ├── player.js    # Player data model
│       ├── ui.js        # UI management and i18n
│       └── websocket.js # WebSocket connection manager
└── CLAUDE.md            # Development documentation
```

## Development

### Testing

**Health Check:**
```bash
curl http://localhost:8080/health
```

**WebSocket Connection Test:**
Use browser developer tools console:
```javascript
const ws = new WebSocket('ws://localhost:8080/ws');
ws.onopen = () => console.log('Connected');
ws.onmessage = (e) => console.log('Message:', e.data);
```

### Architecture

**Backend:**
- `GameManager`: Singleton managing all game rooms
- `GameRoom`: Game session with 2 players and state management
- `Player`: Connected player with WebSocket, ships, and stats
- Thread-safe with `sync.RWMutex` for concurrent access

**Frontend:**
- `Game`: Main controller coordinating game logic
- `BattleshipAI`: AI opponent with difficulty-based strategies
- `Player`: Ship and attack tracking
- `UIManager`: DOM updates and internationalization
- `WebSocketManager`: Connection lifecycle and reconnection

### WebSocket Protocol

**Client → Server:**
- `create_room`: Create new game room
- `join_room`: Join with room_id
- `place_ship`: Place ship at position
- `attack`: Attack coordinates {row, col}

**Server → Client:**
- `player_join`: Player joined notification
- `game_start`: Game begins
- `hit`/`miss`/`sunk`: Attack results
- `win`: Game over
- `error`: Error message

## Deployment

### Linux (systemd)

1. Build the binary:
```bash
go build -o main main.go
```

2. Install and start the service:
```bash
sudo cp battleship.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable battleship
sudo systemctl start battleship
```

3. Check status:
```bash
sudo systemctl status battleship
```

### Docker (Optional)

```dockerfile
FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY . .
RUN go build -o main main.go

FROM alpine:latest
WORKDIR /app
COPY --from=builder /app/main .
COPY static/ static/
EXPOSE 8080
CMD ["./main"]
```

## Contributing

Contributions are welcome! Please follow these guidelines:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly (all three game modes)
5. Submit a pull request

## License

[Your License Here]

## Acknowledgments

Built with Go and vanilla JavaScript for maximum performance and minimal dependencies.
