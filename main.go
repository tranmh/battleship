package main

import (
	"crypto/tls"
	"encoding/json"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/mux"
	"github.com/gorilla/websocket"
)

// Message types
const (
	MsgJoinRoom    = "join_room"
	MsgCreateRoom  = "create_room"
	MsgPlaceShip   = "place_ship"
	MsgAttack      = "attack"
	MsgGameStart   = "game_start"
	MsgGameState   = "game_state"
	MsgPlayerJoin  = "player_join"
	MsgError       = "error"
	MsgHit         = "hit"
	MsgMiss        = "miss"
	MsgSunk        = "sunk"
	MsgWin         = "win"
	MsgTurnSwitch  = "turn_switch"
)

// WebSocket upgrader with comprehensive CORS support
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		// Allow all origins for WebSocket connections
		// In production, you might want to restrict this to specific domains
		return true
	},
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
}

// Ship represents a ship on the board
type Ship struct {
	Name        string `json:"name"`
	Size        int    `json:"size"`
	Row         int    `json:"row"`
	Col         int    `json:"col"`
	Orientation string `json:"orientation"` // "horizontal" or "vertical"
	Hits        int    `json:"hits"`
	Sunk        bool   `json:"sunk"`
}

// Attack represents an attack on the board
type Attack struct {
	Row int  `json:"row"`
	Col int  `json:"col"`
	Hit bool `json:"hit"`
}

// Player represents a connected player
type Player struct {
	ID       string          `json:"id"`
	Name     string          `json:"name"`
	Conn     *websocket.Conn `json:"-"`
	Ships    []Ship          `json:"ships"`
	Attacks  []Attack        `json:"attacks"`
	Ready    bool            `json:"ready"`
	Stats    PlayerStats     `json:"stats"`
}

// PlayerStats tracks player statistics
type PlayerStats struct {
	Hits     int `json:"hits"`
	Misses   int `json:"misses"`
	Shots    int `json:"shots"`
	Accuracy int `json:"accuracy"`
}

// GameRoom represents a game session
type GameRoom struct {
	ID          string    `json:"id"`
	Player1     *Player   `json:"player1"`
	Player2     *Player   `json:"player2"`
	CurrentTurn int       `json:"current_turn"` // 1 or 2
	GameStarted bool      `json:"game_started"`
	GameEnded   bool      `json:"game_ended"`
	Winner      int       `json:"winner"`
	CreatedAt   time.Time `json:"created_at"`
	mutex       sync.RWMutex
}

// Message represents a WebSocket message
type Message struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// GameManager manages all game rooms and connections
type GameManager struct {
	rooms   map[string]*GameRoom
	players map[string]*Player
	mutex   sync.RWMutex
}

// Global game manager
var gameManager = &GameManager{
	rooms:   make(map[string]*GameRoom),
	players: make(map[string]*Player),
}

// Generate random room ID
func generateRoomID() string {
	chars := "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	result := make([]byte, 6)
	for i := range result {
		result[i] = chars[rand.Intn(len(chars))]
	}
	return string(result)
}

// Generate random player ID
func generatePlayerID() string {
	return fmt.Sprintf("player_%d_%d", time.Now().UnixNano(), rand.Intn(1000))
}

// Create a new game room
func (gm *GameManager) createRoom() *GameRoom {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	roomID := generateRoomID()
	room := &GameRoom{
		ID:          roomID,
		CurrentTurn: 1,
		GameStarted: false,
		GameEnded:   false,
		CreatedAt:   time.Now(),
	}
	gm.rooms[roomID] = room
	return room
}

// Join a player to a room
func (gm *GameManager) joinRoom(roomID string, player *Player) (*GameRoom, error) {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	room, exists := gm.rooms[roomID]
	if !exists {
		return nil, fmt.Errorf("room not found")
	}

	room.mutex.Lock()
	defer room.mutex.Unlock()

	if room.Player1 == nil {
		room.Player1 = player
		player.Name = "Player 1"
	} else if room.Player2 == nil {
		room.Player2 = player
		player.Name = "Player 2"
	} else {
		return nil, fmt.Errorf("room is full")
	}

	gm.players[player.ID] = player
	return room, nil
}

// Remove player from room
func (gm *GameManager) removePlayer(playerID string) {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	player, exists := gm.players[playerID]
	if !exists {
		return
	}

	// Find and clean up the room
	for roomID, room := range gm.rooms {
		room.mutex.Lock()
		if room.Player1 != nil && room.Player1.ID == playerID {
			room.Player1 = nil
		}
		if room.Player2 != nil && room.Player2.ID == playerID {
			room.Player2 = nil
		}

		// Remove empty rooms
		if room.Player1 == nil && room.Player2 == nil {
			delete(gm.rooms, roomID)
		}
		room.mutex.Unlock()
	}

	delete(gm.players, playerID)
}

// Send message to player
func sendMessage(player *Player, msgType string, data interface{}) error {
	if player == nil || player.Conn == nil {
		return fmt.Errorf("player or connection is nil")
	}

	message := Message{
		Type: msgType,
		Data: data,
	}

	return player.Conn.WriteJSON(message)
}

// Broadcast message to all players in room
func broadcastToRoom(room *GameRoom, msgType string, data interface{}) {
	room.mutex.RLock()
	defer room.mutex.RUnlock()

	if room.Player1 != nil {
		sendMessage(room.Player1, msgType, data)
	}
	if room.Player2 != nil {
		sendMessage(room.Player2, msgType, data)
	}
}

// Check if ship placement is valid
func isValidShipPlacement(ships []Ship, newShip Ship) bool {
	// Check bounds
	endRow := newShip.Row
	endCol := newShip.Col
	if newShip.Orientation == "horizontal" {
		endCol += newShip.Size - 1
	} else {
		endRow += newShip.Size - 1
	}

	if endRow >= 10 || endCol >= 10 || newShip.Row < 0 || newShip.Col < 0 {
		return false
	}

	// Check collision with existing ships
	for _, ship := range ships {
		if shipsOverlap(ship, newShip) {
			return false
		}
	}

	return true
}

// Check if two ships overlap
func shipsOverlap(ship1, ship2 Ship) bool {
	// Get all positions for both ships
	positions1 := getShipPositions(ship1)
	positions2 := getShipPositions(ship2)

	// Check for any overlapping positions
	for _, pos1 := range positions1 {
		for _, pos2 := range positions2 {
			if pos1[0] == pos2[0] && pos1[1] == pos2[1] {
				return true
			}
		}
	}
	return false
}

// Get all positions occupied by a ship
func getShipPositions(ship Ship) [][2]int {
	var positions [][2]int
	for i := 0; i < ship.Size; i++ {
		row := ship.Row
		col := ship.Col
		if ship.Orientation == "horizontal" {
			col += i
		} else {
			row += i
		}
		positions = append(positions, [2]int{row, col})
	}
	return positions
}

// Check if attack hits any ship
func processAttack(ships []Ship, row, col int) (bool, *Ship) {
	for i := range ships {
		ship := &ships[i]
		positions := getShipPositions(*ship)
		for _, pos := range positions {
			if pos[0] == row && pos[1] == col {
				ship.Hits++
				if ship.Hits >= ship.Size {
					ship.Sunk = true
				}
				return true, ship
			}
		}
	}
	return false, nil
}

// Check if all ships are sunk
func allShipsSunk(ships []Ship) bool {
	for _, ship := range ships {
		if !ship.Sunk {
			return false
		}
	}
	return true
}

// Handle WebSocket connections
func handleWebSocket(w http.ResponseWriter, r *http.Request) {
	// Add CORS headers for WebSocket upgrade
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Origin, Accept, X-Requested-With")
	w.Header().Set("Access-Control-Allow-Credentials", "true")

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}
	defer conn.Close()

	playerID := generatePlayerID()
	player := &Player{
		ID:      playerID,
		Conn:    conn,
		Ships:   make([]Ship, 0),
		Attacks: make([]Attack, 0),
		Ready:   false,
	}

	log.Printf("New player connected: %s from %s", playerID, r.RemoteAddr)

	// Handle messages
	for {
		var msg Message
		err := conn.ReadJSON(&msg)
		if err != nil {
			log.Printf("Read error for player %s: %v", playerID, err)
			gameManager.removePlayer(playerID)
			break
		}

		handleMessage(player, msg)
	}
}

// Handle incoming messages
func handleMessage(player *Player, msg Message) {
	switch msg.Type {
	case MsgCreateRoom:
		room := gameManager.createRoom()
		room.Player1 = player
		player.Name = "Player 1"
		gameManager.players[player.ID] = player

		sendMessage(player, MsgCreateRoom, map[string]interface{}{
			"room_id": room.ID,
			"player_number": 1,
		})

	case MsgJoinRoom:
		data := msg.Data.(map[string]interface{})
		roomID := data["room_id"].(string)

		room, err := gameManager.joinRoom(roomID, player)
		if err != nil {
			sendMessage(player, MsgError, map[string]string{"message": err.Error()})
			return
		}

		playerNumber := 2
		if room.Player1.ID == player.ID {
			playerNumber = 1
		}

		sendMessage(player, MsgJoinRoom, map[string]interface{}{
			"room_id": room.ID,
			"player_number": playerNumber,
		})

		// Notify other player
		broadcastToRoom(room, MsgPlayerJoin, map[string]interface{}{
			"players_count": func() int {
				count := 0
				if room.Player1 != nil { count++ }
				if room.Player2 != nil { count++ }
				return count
			}(),
		})

	case MsgPlaceShip:
		data := msg.Data.(map[string]interface{})
		shipData := data["ship"].(map[string]interface{})

		ship := Ship{
			Name:        shipData["name"].(string),
			Size:        int(shipData["size"].(float64)),
			Row:         int(shipData["row"].(float64)),
			Col:         int(shipData["col"].(float64)),
			Orientation: shipData["orientation"].(string),
			Hits:        0,
			Sunk:        false,
		}

		if !isValidShipPlacement(player.Ships, ship) {
			sendMessage(player, MsgError, map[string]string{"message": "Invalid ship placement"})
			return
		}

		player.Ships = append(player.Ships, ship)

		// Check if player has placed all ships (5 ships total)
		if len(player.Ships) == 5 {
			player.Ready = true
		}

		sendMessage(player, MsgPlaceShip, map[string]interface{}{
			"success": true,
			"ships_placed": len(player.Ships),
			"ready": player.Ready,
		})

		// Check if both players are ready
		room := findPlayerRoom(player.ID)
		if room != nil && room.Player1 != nil && room.Player2 != nil && 
		   room.Player1.Ready && room.Player2.Ready && !room.GameStarted {
			room.GameStarted = true
			broadcastToRoom(room, MsgGameStart, map[string]interface{}{
				"current_turn": room.CurrentTurn,
			})
		}

	case MsgAttack:
		room := findPlayerRoom(player.ID)
		if room == nil || !room.GameStarted || room.GameEnded {
			sendMessage(player, MsgError, map[string]string{"message": "Game not active"})
			return
		}

		// Check if it's player's turn
		playerNumber := 1
		if room.Player2 != nil && room.Player2.ID == player.ID {
			playerNumber = 2
		}

		if room.CurrentTurn != playerNumber {
			sendMessage(player, MsgError, map[string]string{"message": "Not your turn"})
			return
		}

		data := msg.Data.(map[string]interface{})
		row := int(data["row"].(float64))
		col := int(data["col"].(float64))

		// Check if already attacked this position
		for _, attack := range player.Attacks {
			if attack.Row == row && attack.Col == col {
				sendMessage(player, MsgError, map[string]string{"message": "Already attacked this position"})
				return
			}
		}

		// Get opponent
		var opponent *Player
		if playerNumber == 1 {
			opponent = room.Player2
		} else {
			opponent = room.Player1
		}

		// Process attack
		hit, hitShip := processAttack(opponent.Ships, row, col)
		
		attack := Attack{Row: row, Col: col, Hit: hit}
		player.Attacks = append(player.Attacks, attack)
		
		// Update stats
		player.Stats.Shots++
		if hit {
			player.Stats.Hits++
		} else {
			player.Stats.Misses++
		}
		if player.Stats.Shots > 0 {
			player.Stats.Accuracy = (player.Stats.Hits * 100) / player.Stats.Shots
		}

		// Determine message type
		msgType := MsgMiss
		responseData := map[string]interface{}{
			"row": row,
			"col": col,
			"hit": hit,
			"attacker": playerNumber,
		}

		if hit {
			msgType = MsgHit
			if hitShip.Sunk {
				msgType = MsgSunk
				responseData["ship"] = hitShip
			}
		}

		// Check for win condition
		if allShipsSunk(opponent.Ships) {
			room.GameEnded = true
			room.Winner = playerNumber
			msgType = MsgWin
			responseData["winner"] = playerNumber
		} else {
			// Switch turns
			room.CurrentTurn = 3 - room.CurrentTurn // Switch between 1 and 2
			responseData["next_turn"] = room.CurrentTurn
		}

		// Broadcast attack result to both players
		broadcastToRoom(room, msgType, responseData)
	}
}

// Find room containing a player
func findPlayerRoom(playerID string) *GameRoom {
	gameManager.mutex.RLock()
	defer gameManager.mutex.RUnlock()

	for _, room := range gameManager.rooms {
		room.mutex.RLock()
		if (room.Player1 != nil && room.Player1.ID == playerID) ||
		   (room.Player2 != nil && room.Player2.ID == playerID) {
			room.mutex.RUnlock()
			return room
		}
		room.mutex.RUnlock()
	}
	return nil
}

// Health check endpoint
func healthCheck(w http.ResponseWriter, r *http.Request) {
	gameManager.mutex.RLock()
	roomCount := len(gameManager.rooms)
	playerCount := len(gameManager.players)
	gameManager.mutex.RUnlock()

	response := map[string]interface{}{
		"status": "ok",
		"rooms": roomCount,
		"players": playerCount,
		"timestamp": time.Now().Unix(),
		"tls": r.TLS != nil,
		"protocol": func() string {
			if r.TLS != nil {
				return "https"
			}
			return "http"
		}(),
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// Enhanced CORS middleware with preflight support
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Set CORS headers for all requests
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Origin, Accept, Cache-Control, Pragma")
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Access-Control-Max-Age", "86400") // 24 hours

		// Handle preflight OPTIONS requests
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		// Add security headers
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")
		
		// For HTTPS, add HSTS header
		if r.TLS != nil {
			w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		}

		next.ServeHTTP(w, r)
	})
}

// Security middleware for additional protection
func securityMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Rate limiting could be added here
		// Authentication could be added here
		
		// Log requests for monitoring
		log.Printf("%s %s from %s", r.Method, r.URL.Path, r.RemoteAddr)
		
		next.ServeHTTP(w, r)
	})
}

func main() {
	rand.Seed(time.Now().UnixNano())

	r := mux.NewRouter()
	
	// Apply middleware
	r.Use(corsMiddleware)
	r.Use(securityMiddleware)

	// WebSocket endpoint
	r.HandleFunc("/ws", handleWebSocket)
	
	// Health check
	r.HandleFunc("/health", healthCheck).Methods("GET", "OPTIONS")

	// Serve static files (optional)
	r.PathPrefix("/").Handler(http.FileServer(http.Dir("./static/")))

	// Configuration
	port := "8080"
	httpsPort := "8443"
	
	// Get certificate paths from environment variables or use defaults
	certFile := os.Getenv("TLS_CERT_FILE")
	keyFile := os.Getenv("TLS_KEY_FILE")
	
	if certFile == "" {
		certFile = "server.crt"
	}
	if keyFile == "" {
		keyFile = "server.key"
	}

	// Check if certificate files exist
	if _, err := os.Stat(certFile); os.IsNotExist(err) {
		log.Printf("Certificate file %s not found, running HTTP only", certFile)
		log.Printf("Battleship server starting on HTTP port %s", port)
		log.Printf("WebSocket endpoint: ws://localhost:%s/ws", port)
		log.Printf("Health check: http://localhost:%s/health", port)
		
		if err := http.ListenAndServe(":"+port, r); err != nil {
			log.Fatal("HTTP Server failed to start:", err)
		}
		return
	}

	// Configure TLS
	tlsConfig := &tls.Config{
		MinVersion: tls.VersionTLS12,
		CipherSuites: []uint16{
			tls.TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305,
			tls.TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,
		},
		PreferServerCipherSuites: true,
	}

	server := &http.Server{
		Addr:      ":" + httpsPort,
		Handler:   r,
		TLSConfig: tlsConfig,
		// Security timeouts
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	log.Printf("Battleship server starting with HTTPS on port %s", httpsPort)
	log.Printf("WebSocket endpoint: wss://localhost:%s/ws", httpsPort)
	log.Printf("Health check: https://localhost:%s/health", httpsPort)
	log.Printf("Using certificate: %s", certFile)
	log.Printf("Using private key: %s", keyFile)

	// Start HTTPS server
	if err := server.ListenAndServeTLS(certFile, keyFile); err != nil {
		log.Fatal("HTTPS Server failed to start:", err)
	}
}

// Message types
const (
	MsgJoinRoom    = "join_room"
	MsgCreateRoom  = "create_room"
	MsgPlaceShip   = "place_ship"
	MsgAttack      = "attack"
	MsgGameStart   = "game_start"
	MsgGameState   = "game_state"
	MsgPlayerJoin  = "player_join"
	MsgError       = "error"
	MsgHit         = "hit"
	MsgMiss        = "miss"
	MsgSunk        = "sunk"
	MsgWin         = "win"
	MsgTurnSwitch  = "turn_switch"
)

// WebSocket upgrader
var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Allow all origins for development
	},
}

// Ship represents a ship on the board
type Ship struct {
	Name        string `json:"name"`
	Size        int    `json:"size"`
	Row         int    `json:"row"`
	Col         int    `json:"col"`
	Orientation string `json:"orientation"` // "horizontal" or "vertical"
	Hits        int    `json:"hits"`
	Sunk        bool   `json:"sunk"`
}

// Attack represents an attack on the board
type Attack struct {
	Row int  `json:"row"`
	Col int  `json:"col"`
	Hit bool `json:"hit"`
}

// Player represents a connected player
type Player struct {
	ID       string          `json:"id"`
	Name     string          `json:"name"`
	Conn     *websocket.Conn `json:"-"`
	Ships    []Ship          `json:"ships"`
	Attacks  []Attack        `json:"attacks"`
	Ready    bool            `json:"ready"`
	Stats    PlayerStats     `json:"stats"`
}

// PlayerStats tracks player statistics
type PlayerStats struct {
	Hits     int `json:"hits"`
	Misses   int `json:"misses"`
	Shots    int `json:"shots"`
	Accuracy int `json:"accuracy"`
}

// GameRoom represents a game session
type GameRoom struct {
	ID          string    `json:"id"`
	Player1     *Player   `json:"player1"`
	Player2     *Player   `json:"player2"`
	CurrentTurn int       `json:"current_turn"` // 1 or 2
	GameStarted bool      `json:"game_started"`
	GameEnded   bool      `json:"game_ended"`
	Winner      int       `json:"winner"`
	CreatedAt   time.Time `json:"created_at"`
	mutex       sync.RWMutex
}

// Message represents a WebSocket message
type Message struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// GameManager manages all game rooms and connections
type GameManager struct {
	rooms   map[string]*GameRoom
	players map[string]*Player
	mutex   sync.RWMutex
}

// Global game manager
var gameManager = &GameManager{
	rooms:   make(map[string]*GameRoom),
	players: make(map[string]*Player),
}

// Generate random room ID
func generateRoomID() string {
	chars := "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	result := make([]byte, 6)
	for i := range result {
		result[i] = chars[rand.Intn(len(chars))]
	}
	return string(result)
}

// Generate random player ID
func generatePlayerID() string {
	return fmt.Sprintf("player_%d_%d", time.Now().UnixNano(), rand.Intn(1000))
}

// Create a new game room
func (gm *GameManager) createRoom() *GameRoom {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	roomID := generateRoomID()
	room := &GameRoom{
		ID:          roomID,
		CurrentTurn: 1,
		GameStarted: false,
		GameEnded:   false,
		CreatedAt:   time.Now(),
	}
	gm.rooms[roomID] = room
	return room
}

// Join a player to a room
func (gm *GameManager) joinRoom(roomID string, player *Player) (*GameRoom, error) {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	room, exists := gm.rooms[roomID]
	if !exists {
		return nil, fmt.Errorf("room not found")
	}

	room.mutex.Lock()
	defer room.mutex.Unlock()

	if room.Player1 == nil {
		room.Player1 = player
		player.Name = "Player 1"
	} else if room.Player2 == nil {
		room.Player2 = player
		player.Name = "Player 2"
	} else {
		return nil, fmt.Errorf("room is full")
	}

	gm.players[player.ID] = player
	return room, nil
}

// Remove player from room
func (gm *GameManager) removePlayer(playerID string) {
	gm.mutex.Lock()
	defer gm.mutex.Unlock()

	player, exists := gm.players[playerID]
	if !exists {
		return
	}

	// Find and clean up the room
	for roomID, room := range gm.rooms {
		room.mutex.Lock()
		if room.Player1 != nil && room.Player1.ID == playerID {
			room.Player1 = nil
		}
		if room.Player2 != nil && room.Player2.ID == playerID {
			room.Player2 = nil
		}

		// Remove empty rooms
		if room.Player1 == nil && room.Player2 == nil {
			delete(gm.rooms, roomID)
		}
		room.mutex.Unlock()
	}

	delete(gm.players, playerID)
}

// Send message to player
func sendMessage(player *Player, msgType string, data interface{}) error {
	if player == nil || player.Conn == nil {
		return fmt.Errorf("player or connection is nil")
	}

	message := Message{
		Type: msgType,
		Data: data,
	}

	return player.Conn.WriteJSON(message)
}

// Broadcast message to all players in room
func broadcastToRoom(room *GameRoom, msgType string, data interface{}) {
	room.mutex.RLock()
	defer room.mutex.RUnlock()

	if room.Player1 != nil {
		sendMessage(room.Player1, msgType, data)
	}
	if room.Player2 != nil {
		sendMessage(room.Player2, msgType, data)
	}
}

// Check if ship placement is valid
func isValidShipPlacement(ships []Ship, newShip Ship) bool {
	// Check bounds
	endRow := newShip.Row
	endCol := newShip.Col
	if newShip.Orientation == "horizontal" {
		endCol += newShip.Size - 1
	} else {
		endRow += newShip.Size - 1
	}

	if endRow >= 10 || endCol >= 10 || newShip.Row < 0 || newShip.Col < 0 {
		return false
	}

	// Check collision with existing ships
	for _, ship := range ships {
		if shipsOverlap(ship, newShip) {
			return false
		}
	}

	return true
}

// Check if two ships overlap
func shipsOverlap(ship1, ship2 Ship) bool {
	// Get all positions for both ships
	positions1 := getShipPositions(ship1)
	positions2 := getShipPositions(ship2)

	// Check for any overlapping positions
	for _, pos1 := range positions1 {
		for _, pos2 := range positions2 {
			if pos1[0] == pos2[0] && pos1[1] == pos2[1] {
				return true
			}
		}
	}
	return false
}

// Get all positions occupied by a ship
func getShipPositions(ship Ship) [][2]int {
	var positions [][2]int
	for i := 0; i < ship.Size; i++ {
		row := ship.Row
		col := ship.Col
		if ship.Orientation == "horizontal" {
			col += i
		} else {
			row += i
		}
		positions = append(positions, [2]int{row, col})
	}
	return positions
}

// Check if attack hits any ship
func processAttack(ships []Ship, row, col int) (bool, *Ship) {
	for i := range ships {
		ship := &ships[i]
		positions := getShipPositions(*ship)
		for _, pos := range positions {
			if pos[0] == row && pos[1] == col {
				ship.Hits++
				if ship.Hits >= ship.Size {
					ship.Sunk = true
				}
				return true, ship
			}
		}
	}
	return false, nil
}

// Check if all ships are sunk
func allShipsSunk(ships []Ship) bool {
	for _, ship := range ships {
		if !ship.Sunk {
			return false
		}
	}
	return true
}

// Handle WebSocket connections
func handleWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}
	defer conn.Close()

	playerID := generatePlayerID()
	player := &Player{
		ID:      playerID,
		Conn:    conn,
		Ships:   make([]Ship, 0),
		Attacks: make([]Attack, 0),
		Ready:   false,
	}

	log.Printf("New player connected: %s", playerID)

	// Handle messages
	for {
		var msg Message
		err := conn.ReadJSON(&msg)
		if err != nil {
			log.Printf("Read error: %v", err)
			gameManager.removePlayer(playerID)
			break
		}

		handleMessage(player, msg)
	}
}

// Handle incoming messages
func handleMessage(player *Player, msg Message) {
	switch msg.Type {
	case MsgCreateRoom:
		room := gameManager.createRoom()
		room.Player1 = player
		player.Name = "Player 1"
		gameManager.players[player.ID] = player

		sendMessage(player, MsgCreateRoom, map[string]interface{}{
			"room_id": room.ID,
			"player_number": 1,
		})

	case MsgJoinRoom:
		data := msg.Data.(map[string]interface{})
		roomID := data["room_id"].(string)

		room, err := gameManager.joinRoom(roomID, player)
		if err != nil {
			sendMessage(player, MsgError, map[string]string{"message": err.Error()})
			return
		}

		playerNumber := 2
		if room.Player1.ID == player.ID {
			playerNumber = 1
		}

		sendMessage(player, MsgJoinRoom, map[string]interface{}{
			"room_id": room.ID,
			"player_number": playerNumber,
		})

		// Notify other player
		broadcastToRoom(room, MsgPlayerJoin, map[string]interface{}{
			"players_count": func() int {
				count := 0
				if room.Player1 != nil { count++ }
				if room.Player2 != nil { count++ }
				return count
			}(),
		})

	case MsgPlaceShip:
		data := msg.Data.(map[string]interface{})
		shipData := data["ship"].(map[string]interface{})

		ship := Ship{
			Name:        shipData["name"].(string),
			Size:        int(shipData["size"].(float64)),
			Row:         int(shipData["row"].(float64)),
			Col:         int(shipData["col"].(float64)),
			Orientation: shipData["orientation"].(string),
			Hits:        0,
			Sunk:        false,
		}

		if !isValidShipPlacement(player.Ships, ship) {
			sendMessage(player, MsgError, map[string]string{"message": "Invalid ship placement"})
			return
		}

		player.Ships = append(player.Ships, ship)

		// Check if player has placed all ships (5 ships total)
		if len(player.Ships) == 5 {
			player.Ready = true
		}

		sendMessage(player, MsgPlaceShip, map[string]interface{}{
			"success": true,
			"ships_placed": len(player.Ships),
			"ready": player.Ready,
		})

		// Check if both players are ready
		room := findPlayerRoom(player.ID)
		if room != nil && room.Player1 != nil && room.Player2 != nil && 
		   room.Player1.Ready && room.Player2.Ready && !room.GameStarted {
			room.GameStarted = true
			broadcastToRoom(room, MsgGameStart, map[string]interface{}{
				"current_turn": room.CurrentTurn,
			})
		}

	case MsgAttack:
		room := findPlayerRoom(player.ID)
		if room == nil || !room.GameStarted || room.GameEnded {
			sendMessage(player, MsgError, map[string]string{"message": "Game not active"})
			return
		}

		// Check if it's player's turn
		playerNumber := 1
		if room.Player2 != nil && room.Player2.ID == player.ID {
			playerNumber = 2
		}

		if room.CurrentTurn != playerNumber {
			sendMessage(player, MsgError, map[string]string{"message": "Not your turn"})
			return
		}

		data := msg.Data.(map[string]interface{})
		row := int(data["row"].(float64))
		col := int(data["col"].(float64))

		// Check if already attacked this position
		for _, attack := range player.Attacks {
			if attack.Row == row && attack.Col == col {
				sendMessage(player, MsgError, map[string]string{"message": "Already attacked this position"})
				return
			}
		}

		// Get opponent
		var opponent *Player
		if playerNumber == 1 {
			opponent = room.Player2
		} else {
			opponent = room.Player1
		}

		// Process attack
		hit, hitShip := processAttack(opponent.Ships, row, col)
		
		attack := Attack{Row: row, Col: col, Hit: hit}
		player.Attacks = append(player.Attacks, attack)
		
		// Update stats
		player.Stats.Shots++
		if hit {
			player.Stats.Hits++
		} else {
			player.Stats.Misses++
		}
		if player.Stats.Shots > 0 {
			player.Stats.Accuracy = (player.Stats.Hits * 100) / player.Stats.Shots
		}

		// Determine message type
		msgType := MsgMiss
		responseData := map[string]interface{}{
			"row": row,
			"col": col,
			"hit": hit,
			"attacker": playerNumber,
		}

		if hit {
			msgType = MsgHit
			if hitShip.Sunk {
				msgType = MsgSunk
				responseData["ship"] = hitShip
			}
		}

		// Check for win condition
		if allShipsSunk(opponent.Ships) {
			room.GameEnded = true
			room.Winner = playerNumber
			msgType = MsgWin
			responseData["winner"] = playerNumber
		} else {
			// Switch turns
			room.CurrentTurn = 3 - room.CurrentTurn // Switch between 1 and 2
			responseData["next_turn"] = room.CurrentTurn
		}

		// Broadcast attack result to both players
		broadcastToRoom(room, msgType, responseData)
	}
}

// Find room containing a player
func findPlayerRoom(playerID string) *GameRoom {
	gameManager.mutex.RLock()
	defer gameManager.mutex.RUnlock()

	for _, room := range gameManager.rooms {
		room.mutex.RLock()
		if (room.Player1 != nil && room.Player1.ID == playerID) ||
		   (room.Player2 != nil && room.Player2.ID == playerID) {
			room.mutex.RUnlock()
			return room
		}
		room.mutex.RUnlock()
	}
	return nil
}

// Health check endpoint
func healthCheck(w http.ResponseWriter, r *http.Request) {
	gameManager.mutex.RLock()
	roomCount := len(gameManager.rooms)
	playerCount := len(gameManager.players)
	gameManager.mutex.RUnlock()

	response := map[string]interface{}{
		"status": "ok",
		"rooms": roomCount,
		"players": playerCount,
		"timestamp": time.Now().Unix(),
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// CORS middleware
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func main() {
	rand.Seed(time.Now().UnixNano())

	r := mux.NewRouter()
	r.Use(corsMiddleware)

	// WebSocket endpoint
	r.HandleFunc("/ws", handleWebSocket)
	
	// Health check
	r.HandleFunc("/health", healthCheck).Methods("GET")

	// Serve static files (optional)
	r.PathPrefix("/").Handler(http.FileServer(http.Dir("./static/")))

	port := "8080"
	log.Printf("Battleship server starting on port %s", port)
	log.Printf("WebSocket endpoint: ws://localhost:%s/ws", port)
	log.Printf("Health check: http://localhost:%s/health", port)

	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal("Server failed to start:", err)
	}
}