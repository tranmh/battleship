class Player {
    constructor(name) {
        this.name = name;
        this.ships = [];
        this.attacks = [];
        this.stats = {
            hits: 0,
            misses: 0,
            shots: 0,
            accuracy: 0
        };
    }

    addAttack(row, col, hit) {
        const attack = { row, col, hit };
        this.attacks.push(attack);
        this.stats.shots++;
        
        if (hit) {
            this.stats.hits++;
        } else {
            this.stats.misses++;
        }
        
        // Update accuracy
        if (this.stats.shots > 0) {
            this.stats.accuracy = Math.round((this.stats.hits / this.stats.shots) * 100);
        }
    }

    hasAttackedPosition(row, col) {
        return this.attacks.some(attack => attack.row === row && attack.col === col);
    }

    addShip(ship) {
        this.ships.push(ship);
    }

    clearShips() {
        this.ships = [];
    }

    getAllShipsPlaced(requiredShips) {
        return requiredShips.every(shipType => 
            this.ships.filter(ship => ship.name === shipType.name).length === shipType.count
        );
    }

    allShipsSunk() {
        return this.ships.every(ship => ship.hits >= ship.size);
    }

    getShipsLeft() {
        return this.ships.filter(ship => ship.hits < ship.size).length;
    }

    findShipAt(row, col) {
        return this.ships.find(ship => {
            for (let i = 0; i < ship.size; i++) {
                const shipRow = ship.orientation === 'horizontal' ? ship.row : ship.row + i;
                const shipCol = ship.orientation === 'horizontal' ? ship.col + i : ship.col;
                if (shipRow === row && shipCol === col) return true;
            }
            return false;
        });
    }

    isShipAt(row, col) {
        return this.findShipAt(row, col) !== undefined;
    }

    reset() {
        this.ships = [];
        this.attacks = [];
        this.stats = {
            hits: 0,
            misses: 0,
            shots: 0,
            accuracy: 0
        };
    }
}