class WebSocketManager {
    constructor(game) {
        this.game = game;
        this.websocket = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 5000;
    }

    connect() {
        try {
            // Try both secure and insecure connections
            const wsUrl = window.location.protocol === 'https:' 
                ? `wss://${window.location.hostname}:8443/ws`
                : `ws://${window.location.hostname}:8080/ws`;
            
            console.log('Connecting to:', wsUrl);
            this.websocket = new WebSocket(wsUrl);
            
            this.websocket.onopen = () => {
                this.isConnected = true;
                this.reconnectAttempts = 0;
                this.updateConnectionStatus();
                console.log('WebSocket connected');
            };

            this.websocket.onclose = (event) => {
                this.isConnected = false;
                this.updateConnectionStatus();
                console.log('WebSocket disconnected:', event.code, event.reason);
                
                // Try to reconnect if we were in an online game
                if (this.game.gameMode === 'online' && this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.scheduleReconnect();
                }
            };

            this.websocket.onerror = (error) => {
                console.log('WebSocket error:', error);
                this.isConnected = false;
                this.updateConnectionStatus();
            };

            this.websocket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    this.handleMessage(message);
                } catch (error) {
                    console.error('Error parsing WebSocket message:', error);
                }
            };

        } catch (error) {
            console.log('Failed to connect to WebSocket:', error);
            this.isConnected = false;
            this.updateConnectionStatus();
        }
    }

    scheduleReconnect() {
        this.reconnectAttempts++;
        console.log(`Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
        
        setTimeout(() => {
            if (!this.isConnected && this.game.gameMode === 'online') {
                this.connect();
            }
        }, this.reconnectDelay);
    }

    disconnect() {
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
        }
        this.isConnected = false;
        this.updateConnectionStatus();
    }

    send(type, data = {}) {
        if (this.websocket && this.isConnected) {
            const message = { type, data };
            this.websocket.send(JSON.stringify(message));
            console.log('Sent message:', message);
        } else {
            console.warn('WebSocket not connected, cannot send message:', type);
        }
    }

    updateConnectionStatus() {
        const statusElement = document.getElementById('connection-status');
        const onlineButton = document.getElementById('online-multiplayer');
        
        if (this.isConnected) {
            statusElement.textContent = '🟢 Online';
            statusElement.className = 'connection-status connected';
            onlineButton.disabled = false;
        } else {
            statusElement.textContent = '🔴 Offline';
            statusElement.className = 'connection-status disconnected';
            onlineButton.disabled = true;
        }
    }

    handleMessage(message) {
        console.log('Received message:', message);
        
        switch (message.type) {
            case 'create_room':
                this.game.handleRoomCreated(message.data);
                break;
            case 'join_room':
                this.game.handleRoomJoined(message.data);
                break;
            case 'player_join':
                this.game.handlePlayerJoined(message.data);
                break;
            case 'game_start':
                this.game.handleOnlineGameStart(message.data);
                break;
            case 'place_ship':
                this.game.handleShipPlaced(message.data);
                break;
            case 'hit':
            case 'miss':
            case 'sunk':
                this.game.handleAttackResult(message);
                break;
            case 'win':
                this.game.handleGameWin(message.data);
                break;
            case 'error':
                this.game.handleError(message.data);
                break;
            default:
                console.warn('Unknown message type:', message.type);
        }
    }
}