// Application entry point
let game;

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing Battleship game...');
    game = new Game();
    console.log('Game initialized successfully');
});

// Handle page visibility change to pause/resume online connections
document.addEventListener('visibilitychange', () => {
    if (game && game.websocket) {
        if (document.hidden) {
            console.log('Page hidden, maintaining connection...');
        } else {
            console.log('Page visible, checking connection...');
            if (!game.websocket.isConnected && game.gameMode === 'online') {
                console.log('Reconnecting to server...');
                game.websocket.connect();
            }
        }
    }
});

// Handle beforeunload to clean up connections
window.addEventListener('beforeunload', () => {
    if (game && game.websocket && game.websocket.isConnected) {
        console.log('Cleaning up WebSocket connection...');
        game.websocket.disconnect();
    }
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    // Don't show error to user for non-critical errors
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    // Prevent the default browser behavior
    event.preventDefault();
});