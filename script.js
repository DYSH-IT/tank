document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const enemiesLeftSpan = document.getElementById('enemies-left');

    const TILE_SIZE = 20;
    const BOARD_WIDTH_TILES = 26;
    const BOARD_HEIGHT_TILES = 26;

    let playerTank;
    let enemyTanks = [];
    let bullets = [];
    let map = [];

    // Game Element Types
    const ELEMENT = {
        EMPTY: 0,
        WALL: 1,
        STEEL: 2,
        PLAYER: 'player',
        ENEMY: 'enemy'
    };

    // Directions
    const DIR = {
        UP: 'up',
        DOWN: 'down',
        LEFT: 'left',
        RIGHT: 'right'
    };

    // --- MAP CREATION ---
    function createMap() {
        // Create an empty map
        map = Array(BOARD_HEIGHT_TILES).fill(null).map(() => Array(BOARD_WIDTH_TILES).fill(ELEMENT.EMPTY));

        // Add some random walls
        for (let i = 0; i < 100; i++) {
            const x = Math.floor(Math.random() * BOARD_WIDTH_TILES);
            const y = Math.floor(Math.random() * BOARD_HEIGHT_TILES);
            map[y][x] = ELEMENT.WALL;
        }
        
        // Add some random steel walls
        for (let i = 0; i < 25; i++) {
            const x = Math.floor(Math.random() * BOARD_WIDTH_TILES);
            const y = Math.floor(Math.random() * BOARD_HEIGHT_TILES);
            map[y][x] = ELEMENT.STEEL;
        }
    }

    function drawMap() {
        gameBoard.innerHTML = ''; // Clear previous map
        for (let y = 0; y < BOARD_HEIGHT_TILES; y++) {
            for (let x = 0; x < BOARD_WIDTH_TILES; x++) {
                const tile = document.createElement('div');
                tile.id = `tile-${y}-${x}`; // Assign a unique ID
                tile.classList.add('tile');
                tile.style.gridColumnStart = x + 1;
                tile.style.gridRowStart = y + 1;
                if (map[y][x] === ELEMENT.WALL) {
                    tile.classList.add('wall');
                }
                if (map[y][x] === ELEMENT.STEEL) {
                    tile.classList.add('steel');
                }
                gameBoard.appendChild(tile);
            }
        }
    }

    // --- TANK CREATION & MOVEMENT ---
    class Tank {
        constructor(x, y, type, direction = DIR.UP) {
            this.x = x;
            this.y = y;
            this.type = type;
            this.direction = direction;
            this.element = document.createElement('div');
            this.element.classList.add('tank', `${type}-tank`);
            this.updatePosition();
            gameBoard.appendChild(this.element);
        }

        updatePosition() {
            this.element.style.left = `${this.x * TILE_SIZE}px`;
            this.element.style.top = `${this.y * TILE_SIZE}px`;
        }

        move(direction) {
            this.direction = direction;
            let newX = this.x;
            let newY = this.y;

            if (direction === DIR.UP) newY--;
            if (direction === DIR.DOWN) newY++;
            if (direction === DIR.LEFT) newX--;
            if (direction === DIR.RIGHT) newX++;

            if (this.canMoveTo(newX, newY)) {
                this.x = newX;
                this.y = newY;
                this.updatePosition();
            }
        }

        canMoveTo(x, y) {
            // Check board boundaries
            if (x < 0 || x >= BOARD_WIDTH_TILES || y < 0 || y >= BOARD_HEIGHT_TILES) {
                return false;
            }
            // Check for walls
            if (map[y][x] === ELEMENT.WALL || map[y][x] === ELEMENT.STEEL) {
                return false;
            }
            // Check for other tanks (simple check)
            // A more robust solution would check all other tank positions
            return true;
        }

        shoot() {
            const bullet = new Bullet(this.x, this.y, this.direction, this.type);
            bullets.push(bullet);
        }
        
        destroy() {
            this.element.remove();
            if (this.type === ELEMENT.ENEMY) {
                enemyTanks = enemyTanks.filter(t => t !== this);
                updateInfo();
            }
        }
    }

    // --- BULLET CREATION & MOVEMENT ---
    class Bullet {
        constructor(x, y, direction, ownerType) {
            this.x = x * TILE_SIZE + (TILE_SIZE / 2) - 3; // Center it
            this.y = y * TILE_SIZE + (TILE_SIZE / 2) - 3;
            this.direction = direction;
            this.ownerType = ownerType;
            this.speed = 5;
            this.element = document.createElement('div');
            this.element.classList.add('bullet');
            this.updatePosition();
            gameBoard.appendChild(this.element);
        }

        updatePosition() {
            this.element.style.left = `${this.x}px`;
            this.element.style.top = `${this.y}px`;
        }

        move() {
            if (this.direction === DIR.UP) this.y -= this.speed;
            if (this.direction === DIR.DOWN) this.y += this.speed;
            if (this.direction === DIR.LEFT) this.x -= this.speed;
            if (this.direction === DIR.RIGHT) this.x += this.speed;
            this.updatePosition();
            this.checkCollision();
        }

        checkCollision() {
            // Board boundaries
            if (this.x < 0 || this.x > BOARD_WIDTH_TILES * TILE_SIZE || this.y < 0 || this.y > BOARD_HEIGHT_TILES * TILE_SIZE) {
                this.destroy();
                return;
            }

            const tileX = Math.floor(this.x / TILE_SIZE);
            const tileY = Math.floor(this.y / TILE_SIZE);

            if (tileX < 0 || tileX >= BOARD_WIDTH_TILES || tileY < 0 || tileY >= BOARD_HEIGHT_TILES) return;

            // Wall collision
            if (map[tileY][tileX] === ELEMENT.WALL) {
                map[tileY][tileX] = ELEMENT.EMPTY;
                const wallTile = document.getElementById(`tile-${tileY}-${tileX}`);
                if (wallTile) {
                    wallTile.classList.remove('wall');
                }
                this.destroy();
                return;
            } else if (map[tileY][tileX] === ELEMENT.STEEL) {
                this.destroy();
                return;
            }

            // Tank collision
            if (this.ownerType === ELEMENT.ENEMY) {
                if (tileX === playerTank.x && tileY === playerTank.y) {
                    this.destroy();
                    alert('Game Over!');
                    initGame(); // Restart
                }
            } else { // Player's bullet
                enemyTanks.forEach(enemy => {
                    if (tileX === enemy.x && tileY === enemy.y) {
                        this.destroy();
                        enemy.destroy();
                    }
                });
            }
        }

        destroy() {
            this.element.remove();
            bullets = bullets.filter(b => b !== this);
        }
    }

    // --- GAME LOGIC ---
    function gameLoop() {
        // Move bullets
        bullets.forEach(bullet => bullet.move());
        
        // Simple Enemy AI
        enemyTanks.forEach(enemy => {
            const moveChoice = Math.random();
            if (moveChoice < 0.01) { // Low probability to change direction
                const directions = [DIR.UP, DIR.DOWN, DIR.LEFT, DIR.RIGHT];
                enemy.move(directions[Math.floor(Math.random() * 4)]);
            } else if (moveChoice < 0.02) { // Low probability to shoot
                 enemy.shoot();
            }
            else {
                enemy.move(enemy.direction); // Keep moving
            }
        });

        checkWinCondition();
        requestAnimationFrame(gameLoop);
    }

    function checkWinCondition() {
        if (enemyTanks.length === 0) {
            alert('You Win!');
            initGame();
        }
    }

    function updateInfo() {
        enemiesLeftSpan.textContent = enemyTanks.length;
    }

    // --- CONTROLS ---
    document.addEventListener('keydown', (e) => {
        if (!playerTank) return;
        switch (e.key) {
            case 'ArrowUp':
                playerTank.move(DIR.UP);
                break;
            case 'ArrowDown':
                playerTank.move(DIR.DOWN);
                break;
            case 'ArrowLeft':
                playerTank.move(DIR.LEFT);
                break;
            case 'ArrowRight':
                playerTank.move(DIR.RIGHT);
                break;
            case ' ':
                e.preventDefault(); // Prevent page scroll
                playerTank.shoot();
                break;
        }
    });

    // --- INITIALIZATION ---
    function initGame() {
        // Clear previous game state
        bullets.forEach(b => b.destroy());
        bullets = [];
        enemyTanks.forEach(t => t.destroy());
        enemyTanks = [];
        if(playerTank) playerTank.destroy();

        createMap();
        drawMap();

        // Create player
        playerTank = new Tank(12, 24, ELEMENT.PLAYER, DIR.UP);

        // Create enemies
        enemyTanks.push(new Tank(0, 0, ELEMENT.ENEMY, DIR.DOWN));
        enemyTanks.push(new Tank(12, 0, ELEMENT.ENEMY, DIR.DOWN));
        enemyTanks.push(new Tank(25, 0, ELEMENT.ENEMY, DIR.DOWN));

        updateInfo();
    }

    initGame();
    gameLoop();
});
