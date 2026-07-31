const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Отключаем сглаживание для четкой пиксельной графики
ctx.imageSmoothingEnabled = false;

// --- АУДИОСИСТЕМА ДЛЯ ЗВУКОВ ТАНКОВ ---
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

let soundMoveBuffer = null;
let soundIdleBuffer = null;
let soundLevelStartBuffer = null;
let soundShotBuffer = null;
let soundBoomBuffer = null;
let soundBricksBuffer = null;
let soundTankUpgradeBuffer = null;
let soundNukeUpgradeBuffer = null;
let soundNukeBoomBuffer = null;
let soundBossThemeBuffer = null; //[cite: 9]

// Общая громкость игры (мастер-громкость)
let masterGainNode = null;

// Источники звуков для обычных танков
let normalMoveSource = null;
let normalIdleSource = null;

// Источники звуков для Босса (с пониженным тоном)
let bossMoveSource = null;
let bossIdleSource = null;

// Фоновая музыка босса (закольцованная)[cite: 9]
let bossThemeSource = null;

// Инициализация аудиоконтекста и загрузка файлов
function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContextClass();
        masterGainNode = audioCtx.createGain();
        // Делаем звук в целом тише
        masterGainNode.gain.value = 0.35;
        masterGainNode.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (!soundMoveBuffer) {
        fetch('assets/sounds/tank_move.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundMoveBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки tank_move.mp3:', err));
    }

    if (!soundIdleBuffer) {
        fetch('assets/sounds/tank_idle.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundIdleBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки tank_idle.mp3:', err));
    }

    if (!soundLevelStartBuffer) {
        fetch('assets/sounds/battle-city_lvl_start.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundLevelStartBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки battle-city_lvl_start.mp3:', err));
    }

    if (!soundShotBuffer) {
        fetch('assets/sounds/shot.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundShotBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки shot.mp3:', err));
    }

    if (!soundBoomBuffer) {
        fetch('assets/sounds/boom.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundBoomBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки boom.mp3:', err));
    }

    if (!soundBricksBuffer) {
        fetch('assets/sounds/bricks.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundBricksBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки bricks.mp3:', err));
    }

    if (!soundTankUpgradeBuffer) {
        fetch('assets/sounds/tank_upgrade_sound.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundTankUpgradeBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки tank_upgrade_sound.mp3:', err));
    }

    if (!soundNukeUpgradeBuffer) {
        fetch('assets/sounds/nuke_upgrade_sound.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundNukeUpgradeBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки nuke_upgrade_sound.mp3:', err));
    }

    if (!soundNukeBoomBuffer) {
        fetch('assets/sounds/nuke_boom.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundNukeBoomBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки nuke_boom.mp3:', err));
    }

    if (!soundBossThemeBuffer) {
        fetch('assets/sounds/Boss Theme.mp3')
            .then(res => res.arrayBuffer())
            .then(data => audioCtx.decodeAudioData(data))
            .then(buffer => { soundBossThemeBuffer = buffer; })
            .catch(err => console.log('Ошибка загрузки Boss Theme.mp3:', err));
    }
}

// Универсальная функция для воспроизведения разовых звуков
function playSoundEffect(buffer, playbackRate = 1.0) {
    if (!audioCtx || !buffer || !masterGainNode) return;
    try {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = playbackRate;
        source.connect(masterGainNode);
        source.start(0);
    } catch (e) {
        console.log('Ошибка воспроизведения звука:', e);
    }
}

// Функция для воспроизведения особо громких звуков (ядерки)[cite: 9]
function playLoudSoundEffect(buffer, volumeMultiplier = 3.0) {
    if (!audioCtx || !buffer) return;
    try {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = volumeMultiplier; // Увеличиваем громкость ядерки
        
        source.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        source.start(0);
    } catch (e) {
        console.log('Ошибка воспроизведения громкого звука:', e);
    }
}

// Управление фоновой музыкой босса[cite: 9]
function updateBossThemeAudio() {
    if (!audioCtx || !masterGainNode) return;

    const shouldPlayBossTheme = (gameState === 'campaign' && currentLevel === 10 && levelIntroPhase === 0 && !isGameOver && boss.active);

    if (shouldPlayBossTheme && soundBossThemeBuffer) {
        if (!bossThemeSource) {
            bossThemeSource = audioCtx.createBufferSource();
            bossThemeSource.buffer = soundBossThemeBuffer;
            bossThemeSource.loop = true;
            bossThemeSource.connect(masterGainNode);
            bossThemeSource.start(0);
        }
    } else {
        if (bossThemeSource) {
            try { bossThemeSource.stop(); } catch (e) {}
            bossThemeSource.disconnect();
            bossThemeSource = null;
        }
    }
}

// Включение аудио при любом первом взаимодействии пользователя
window.addEventListener('click', initAudio, { once: false });
window.addEventListener('keydown', initAudio, { once: false });

// Управление закольцованным звуком
function setLoopingSound(sourceObj, buffer, pitch, shouldPlay) {
    if (shouldPlay && buffer && audioCtx && masterGainNode) {
        if (!sourceObj.source) {
            const source = audioCtx.createBufferSource();
            source.buffer = buffer;
            source.loop = true;
            source.playbackRate.value = pitch;
            source.connect(masterGainNode);
            source.start(0);
            sourceObj.source = source;
        }
    } else {
        if (sourceObj.source) {
            try { sourceObj.source.stop(); } catch (e) {}
            sourceObj.source.disconnect();
            sourceObj.source = null;
        }
    }
}

const normalMoveSound = { source: null };
const normalIdleSound = { source: null };
const bossMoveSound = { source: null };
const bossIdleSound = { source: null };

function updateTankAudio() {
    updateBossThemeAudio(); //[cite: 9]

    if (!audioCtx || gameState === 'menu' || (gameState === 'campaign' && levelIntroPhase > 0)) {
        setLoopingSound(normalMoveSound, soundMoveBuffer, 1.0, false);
        setLoopingSound(normalIdleSound, soundIdleBuffer, 1.0, false);
        setLoopingSound(bossMoveSound, soundMoveBuffer, 0.7, false);
        setLoopingSound(bossIdleSound, soundIdleBuffer, 0.7, false);
        return;
    }

    let playerHasMoving = false;
    let playerHasIdle = false;

    if (player.hp > 0) {
        if (player.isMoving) playerHasMoving = true;
        else playerHasIdle = true;
    }

    setLoopingSound(normalMoveSound, soundMoveBuffer, 1.0, playerHasMoving);
    setLoopingSound(normalIdleSound, soundIdleBuffer, 1.0, !playerHasMoving && playerHasIdle);

    setLoopingSound(bossMoveSound, soundMoveBuffer, 0.75, false);
    setLoopingSound(bossIdleSound, soundIdleBuffer, 0.7, false);
}

// --- СОСТОЯНИЯ ИГРЫ И ПРОГРЕССА ---
let gameState = 'menu';
let isSandboxUnlocked = false;          
let showSandboxUnlockedNotice = false;  
let sandboxShakeTimer = 0;             
let sandboxErrorTimer = 0;             

// --- НАСТРОЙКИ КАМПАНИИ ---
let currentLevel = 1;
let levelIntroPhase = 0; // 0: Не активен, 1: "Lvl X", 2: Иконка + описания
let levelIntroTimer = 0;
let campaignEnemiesLeft = 10; 
let isLevelWon = false;       

let campaignSpawnQueue = [];

// --- НАСТРОЙКИ КНОПОК МЕНЮ ---
const menuButtons = {
    campaign: {
        text: 'Кампания',
        x: 0, y: 220, width: 0, height: 24,
        isHovered: false
    },
    sandbox: {
        text: 'Песочница',
        x: 0, y: 280, width: 0, height: 24,
        isHovered: false
    }
};

// --- ЗАГРУЗКА СПРАЙТОВ ИГРОКА (Уровень 1) ---
const playerSprite1 = new Image();
playerSprite1.src = 'assets/tank_player.png';

const playerSprite2 = new Image();
playerSprite2.src = 'assets/tank_player2.png';

let isPlayer1Loaded = false;
let isPlayer2Loaded = false;

playerSprite1.onload = () => { isPlayer1Loaded = true; };
playerSprite2.onload = () => { isPlayer2Loaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ ИГРОКА (Уровень 2 - Прокачанный) ---
const playerUpgradedSprite1 = new Image();
playerUpgradedSprite1.src = 'assets/tank2_player.png';

const playerUpgradedSprite2 = new Image();
playerUpgradedSprite2.src = 'assets/tank2_player2.png';

let isPlayerUpgraded1Loaded = false;
let isPlayerUpgraded2Loaded = false;

playerUpgradedSprite1.onload = () => { isPlayerUpgraded1Loaded = true; };
playerUpgradedSprite2.onload = () => { isPlayerUpgraded2Loaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ ВРАГОВ ---
const enemySprite1 = new Image();
enemySprite1.src = 'assets/tank_enemy.png';

const enemySprite2 = new Image();
enemySprite2.src = 'assets/tank_enemy2.png';

let isEnemy1Loaded = false;
let isEnemy2Loaded = false;

enemySprite1.onload = () => { isEnemy1Loaded = true; };
enemySprite2.onload = () => { isEnemy2Loaded = true; };

const lightEnemySprite = new Image();
lightEnemySprite.src = 'assets/tank2_enemy.png';

let isLightEnemyLoaded = false;
lightEnemySprite.onload = () => { isLightEnemyLoaded = true; };

const heavyEnemySprite1 = new Image();
heavyEnemySprite1.src = 'assets/tank3_enemy_1.png';

const heavyEnemySprite2 = new Image();
heavyEnemySprite2.src = 'assets/tank3_enemy2.png';

let isHeavyEnemy1Loaded = false;
let isHeavyEnemy2Loaded = false;

heavyEnemySprite1.onload = () => { isHeavyEnemy1Loaded = true; };
heavyEnemySprite2.onload = () => { isHeavyEnemy2Loaded = true; };

const emeraldHeavyEnemySprite1 = new Image();
emeraldHeavyEnemySprite1.src = 'assets/tank4_enemy1.png';

const emeraldHeavyEnemySprite2 = new Image();
emeraldHeavyEnemySprite2.src = 'assets/tank4_enemy2.png';

let isEmeraldHeavy1Loaded = false;
let isEmeraldHeavy2Loaded = false;

emeraldHeavyEnemySprite1.onload = () => { isEmeraldHeavy1Loaded = true; };
emeraldHeavyEnemySprite2.onload = () => { isEmeraldHeavy2Loaded = true; };

const rubySuperHeavySprite1 = new Image();
rubySuperHeavySprite1.src = 'assets/tank5_enemy1.png';

const rubySuperHeavySprite2 = new Image();
rubySuperHeavySprite2.src = 'assets/tank5_enemy2.png';

let isRubySuperHeavy1Loaded = false;
let isRubySuperHeavy2Loaded = false;

rubySuperHeavySprite1.onload = () => { isRubySuperHeavy1Loaded = true; };
rubySuperHeavySprite2.onload = () => { isRubySuperHeavy2Loaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ БОССА И СИРЕНЫ ---
const bossSprite1 = new Image();
bossSprite1.src = 'assets/Boss1.png';

const bossSprite2 = new Image();
bossSprite2.src = 'assets/Boss2.png';

const bossSiluetSprite = new Image();
bossSiluetSprite.src = 'assets/boss_siluet.png';

const sirenSprite = new Image();
sirenSprite.src = 'assets/siren.png';

let isBoss1Loaded = false;
let isBoss2Loaded = false;
let isBossSiluetLoaded = false;
let isSirenLoaded = false;

bossSprite1.onload = () => { isBoss1Loaded = true; };
bossSprite2.onload = () => { isBoss2Loaded = true; };
bossSiluetSprite.onload = () => { isBossSiluetLoaded = true; };
sirenSprite.onload = () => { isSirenLoaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ КИРПИЧЕЙ ---
const brickImages = [];
['brick', 'brick2', 'brick3'].forEach((name, index) => {
    const img = new Image();
    img.src = `assets/${name}.png`;
    brickImages[index] = { image: img, loaded: false };
    img.onload = () => { brickImages[index].loaded = true; };
});

// --- ЗАГРУЗКА СПРАЙТА СТАЛИ ---
const steelSprite = new Image();
steelSprite.src = 'assets/steel.png';
let isSteelLoaded = false;
steelSprite.onload = () => { isSteelLoaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ БАФФОВ И ЯДЕРКИ ---
const upgradeSprite = new Image();
upgradeSprite.src = 'assets/tank_upgrade.png';
let isUpgradeLoaded = false;
upgradeSprite.onload = () => { isUpgradeLoaded = true; };

const nukeUpgradeSprite = new Image();
nukeUpgradeSprite.src = 'assets/nuke_uprgade.png';
let isNukeUpgradeLoaded = false;
nukeUpgradeSprite.onload = () => { isNukeUpgradeLoaded = true; };

const nukeSprite = new Image();
nukeSprite.src = 'assets/nuke.png';
let isNukeLoaded = false;
nukeSprite.onload = () => { isNukeLoaded = true; };

// --- ЗАГРУЗКА СПРАЙТА СНАРЯДА ---
const bulletSprite = new Image();
bulletSprite.src = 'assets/bullet.png';
let isBulletLoaded = false;
bulletSprite.onload = () => { isBulletLoaded = true; };

// --- ЗАГРУЗКА СПРАЙТОВ ЩИТА ---
const shieldImages = [];
['shield1', 'shield2'].forEach((name, index) => {
    const img = new Image();
    img.src = `assets/${name}.png`;
    shieldImages[index] = { image: img, loaded: false };
    img.onload = () => { shieldImages[index].loaded = true; };
});

// --- ЗАГРУЗКА СПРАЙТОВ ВЗРЫВОВ ---
const smallBoomImages = [];
['small_boom1', 'small_boom2', 'small_boom3'].forEach((name, index) => {
    const img = new Image();
    img.src = `assets/${name}.png`;
    smallBoomImages[index] = { image: img, loaded: false };
    img.onload = () => { smallBoomImages[index].loaded = true; };
});

const bigBoomImages = [];
['big_boom1', 'big_boom2'].forEach((name, index) => {
    const img = new Image();
    img.src = `assets/${name}.png`;
    bigBoomImages[index] = { image: img, loaded: false };
    img.onload = () => { bigBoomImages[index].loaded = true; };
});

class EmeraldTankModifier {
    static apply(tank) {
        tank.isEmerald = true;
        tank.hp = Math.max(0.5, tank.hp - 0.5);
        tank.bulletDamage = tank.bulletDamage + 0.5;
        tank.isSmart = true;
    }
}

const bullets = [];
const explosions = [];
const enemies = [];
const bricks = [];
const steelBlocks = [];
const powerups = [];

const activeNukes = [];
let currentFlashOpacity = 0;
let currentShakeIntensity = 0;

let powerupSpawnTimer = 0;
const POWERUP_SPAWN_INTERVAL = 12000;
let hasNukeSpawnedThisLevel = false;

const boss = {
    active: false,
    x: 0,
    y: -64,
    size: 56,
    hp: 100,
    maxHp: 100,
    speed: 0.8,
    direction: 'down',
    animFrame: 0,
    animTimer: 0,
    animInterval: 200,
    shootCooldown: 0,
    shootCooldownMax: 600,
    levelTimer: 0,
    isBattleStarted: false,
    isChasing: false,
    chaseTimer: 0,
    chaseDuration: 0,
    chaseCooldownTimer: 0,
    isEnraged: false,
    enrageTimer: 0,
    enrageDuration: 0,
    enrageCooldownTimer: 0,
    moveTimer: 0,
    moveDuration: 0
};

let sirenAngle = 0;

let destroyedBasicEnemies = 0;
let destroyedLightEnemies = 0;
let destroyedHeavyEnemies = 0;
let destroyedEmeraldEnemies = 0;
let destroyedRubyEnemies = 0;

let isGameOver = false;
let gameOverPhase = 0;
let gameOverTimer = 0;
let gameOverOpacity = 0;

const player = {
    x: 160,
    y: 350,
    size: 32,
    speed: 2,
    hp: 3,
    lives: 3,
    bulletSpeed: 4,
    bulletDamage: 1,
    shootCooldownMax: 400,
    isUpgraded: false,
    respawnTimer: 0,
    shieldTimer: 5000,
    shieldFrame: 0,
    shieldAnimTimer: 0,
    direction: 'up',
    isMoving: false,
    animFrame: 0,
    animTimer: 0,
    shootCooldown: 0
};

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.size &&
           rect1.x + rect1.size > rect2.x &&
           rect1.y < rect2.y + rect2.size &&
           rect1.y + rect1.size > rect2.y;
}

function isCollidingWithBlocks(rect) {
    for (let brick of bricks) {
        if (checkCollision(rect, brick)) return true;
    }
    for (let steel of steelBlocks) {
        if (checkCollision(rect, steel)) return true;
    }
    return false;
}

function getSafeSpawnPoint(preferredX, preferredY, size = 32) {
    const testRect = { x: preferredX, y: preferredY, size: size };
    if (!isCollidingWithBlocks(testRect)) {
        return { x: preferredX, y: preferredY };
    }

    for (let radius = 32; radius <= 160; radius += 32) {
        const offsets = [
            { x: 0, y: -radius }, { x: 0, y: radius },
            { x: -radius, y: 0 }, { x: radius, y: 0 },
            { x: -radius, y: -radius }, { x: radius, y: radius },
            { x: -radius, y: radius }, { x: -radius, y: -radius }
        ];

        for (let offset of offsets) {
            const rx = Math.max(0, Math.min(canvas.width - size, preferredX + offset.x));
            const ry = Math.max(0, Math.min(canvas.height - size, preferredY + offset.y));
            if (!isCollidingWithBlocks({ x: rx, y: ry, size: size })) {
                return { x: rx, y: ry };
            }
        }
    }
    return { x: preferredX, y: preferredY };
}

function generateMap() {
    if (currentLevel === 10) return;

    const GRID_SIZE = 32;
    const cols = Math.floor(canvas.width / GRID_SIZE);
    const rows = Math.floor(canvas.height / GRID_SIZE);
    const occupiedCells = new Set();

    const protectedPoints = [
        { x: 160, y: 350 },
        { x: 32, y: 32 },
        { x: canvas.width / 2 - 16, y: 32 },
        { x: canvas.width - 64, y: 32 }
    ];

    protectedPoints.forEach(pt => {
        const c = Math.floor(pt.x / GRID_SIZE);
        const r = Math.floor(pt.y / GRID_SIZE);
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                occupiedCells.add(`${c + dx},${r + dy}`);
            }
        }
    });

    const totalLines = getRandomInt(1, 3);
    for (let l = 0; l < totalLines; l++) {
        const length = getRandomInt(2, 6);
        const isHorizontal = Math.random() < 0.5;

        let startCol = getRandomInt(0, cols - 1);
        let startRow = getRandomInt(0, rows - 1);
        let attempts = 0;

        while (attempts < 100) {
            attempts++;
            let canPlace = true;

            for (let i = 0; i < length; i++) {
                const c = isHorizontal ? startCol + i : startCol;
                const r = isHorizontal ? startRow : startRow + i;

                if (c >= cols || r >= rows || occupiedCells.has(`${c},${r}`)) {
                    canPlace = false;
                    break;
                }
            }

            if (canPlace) {
                for (let i = 0; i < length; i++) {
                    const c = isHorizontal ? startCol + i : startCol;
                    const r = isHorizontal ? startRow : startRow + i;
                    occupiedCells.add(`${c},${r}`);
                    steelBlocks.push({
                        x: c * GRID_SIZE,
                        y: r * GRID_SIZE,
                        size: GRID_SIZE
                    });
                }
                break;
            }

            startCol = getRandomInt(0, cols - 1);
            startRow = getRandomInt(0, rows - 1);
        }
    }

    const count = 30;
    let spawned = 0;
    let attempts = 0;

    while (spawned < count && attempts < 1000) {
        attempts++;
        const col = getRandomInt(0, cols - 1);
        const row = getRandomInt(0, rows - 1);
        const key = `${col},${row}`;

        if (!occupiedCells.has(key)) {
            occupiedCells.add(key);
            bricks.push({
                x: col * GRID_SIZE,
                y: row * GRID_SIZE,
                size: GRID_SIZE,
                hp: 3
            });
            spawned++;
        }
    }
}

function spawnPowerup() {
    if (powerups.length >= 1) return;

    const GRID_SIZE = 32;
    const cols = Math.floor(canvas.width / GRID_SIZE);
    const rows = Math.floor(canvas.height / GRID_SIZE);

    let isNuke = false;
    if (currentLevel === 10) {
        if (Math.random() < 0.5) isNuke = true;
    } else if ((gameState === 'campaign' && currentLevel >= 7) || gameState === 'sandbox') {
        if (!hasNukeSpawnedThisLevel && Math.random() < 0.5) {
            isNuke = true;
        }
    }

    let attempts = 0;
    while (attempts < 100) {
        attempts++;
        const c = getRandomInt(0, cols - 1);
        const r = getRandomInt(0, rows - 1);
        const testRect = { x: c * GRID_SIZE, y: r * GRID_SIZE, size: GRID_SIZE };

        if (!isCollidingWithBlocks(testRect)) {
            if (isNuke && currentLevel !== 10) hasNukeSpawnedThisLevel = true;
            powerups.push({
                x: testRect.x,
                y: testRect.y,
                size: GRID_SIZE,
                type: isNuke ? 'nuke' : 'upgrade'
            });
            break;
        }
    }
}

function configureEnemyType(enemy, newType) {
    enemy.type = newType;
    enemy.isEmerald = false;
    enemy.isSmart = false;
    enemy.isRuby = false;

    if (newType === 'light') {
        enemy.speed = 4;
        enemy.hp = 2;
        enemy.bulletSpeed = 8;
        enemy.bulletSize = 8;
        enemy.bulletDamage = 1;
        enemy.shootCooldownMax = 800;
    } else if (newType === 'heavy') {
        enemy.speed = 2 / 1.5;
        enemy.hp = 5;
        enemy.bulletSpeed = 3.5;
        enemy.bulletSize = 11;
        enemy.bulletDamage = 1.5;
        enemy.shootCooldownMax = 1200;
    } else if (newType === 'emerald_heavy') {
        enemy.speed = 2 / 1.5;
        enemy.hp = 5;
        enemy.bulletSpeed = 3.5;
        enemy.bulletSize = 11;
        enemy.bulletDamage = 1.5;
        enemy.shootCooldownMax = 1300;
        
        EmeraldTankModifier.apply(enemy);
    } else if (newType === 'ruby_superheavy') {
        enemy.isRuby = true;
        enemy.speed = 0.5;
        enemy.hp = 6;
        enemy.bulletSpeed = 3;
        enemy.bulletSize = 12;
        enemy.bulletDamage = 3;
        enemy.shootCooldownMax = 1500;
    } else {
        enemy.speed = 2;
        enemy.hp = 3;
        enemy.bulletSpeed = 4;
        enemy.bulletSize = 8;
        enemy.bulletDamage = 1;
        enemy.shootCooldownMax = 800;
    }
}

function spawnEnemy() {
    if (currentLevel === 10) return;

    const spawnPoints = [
        { x: 32, y: 32 },
        { x: canvas.width / 2 - 16, y: 32 },
        { x: canvas.width - 64, y: 32 }
    ];
    const rawPoint = spawnPoints[getRandomInt(0, spawnPoints.length - 1)];
    const safePoint = getSafeSpawnPoint(rawPoint.x, rawPoint.y, 32);

    let type = 'basic';
    
    if (gameState === 'sandbox') {
        const rand = Math.random();
        if (rand < 0.15) {
            type = 'ruby_superheavy';
        } else if (rand < 0.3) {
            type = 'emerald_heavy';
        } else if (rand < 0.5) {
            type = 'heavy';
        } else if (rand < 0.75) {
            type = 'light';
        }
    } else if (gameState === 'campaign') {
        if (campaignSpawnQueue.length > 0) {
            type = campaignSpawnQueue.pop();
        } else {
            type = 'basic';
        }
    }

    const enemy = {
        id: Math.random(),
        type: type,
        x: safePoint.x,
        y: safePoint.y,
        size: 32,
        speed: 2,
        hp: 3,
        bulletSpeed: 4,
        bulletSize: 8,
        bulletDamage: 1,
        shootCooldownMax: 800,
        shieldTimer: 5000,
        shieldFrame: 0,
        shieldAnimTimer: 0,
        direction: 'down',
        state: 'idle',
        actionTimer: 0,
        actionDuration: 0,
        shootCooldown: 0,
        animFrame: 0,
        animTimer: 0
    };
    
    configureEnemyType(enemy, type);
    startEnemyMovement(enemy);
    enemies.push(enemy);
}

function initLevel(levelNum) {
    currentLevel = levelNum;
    levelIntroPhase = 1;
    levelIntroTimer = 0;
    isLevelWon = false;
    hasNukeSpawnedThisLevel = false;

    // Инициализируем аудио перед стартом уровня, чтобы аудиоконтекст точно был готов
    initAudio();
    playSoundEffect(soundLevelStartBuffer, 1.0);

    activeNukes.length = 0;

    boss.active = (levelNum === 10);
    boss.hp = 100;
    boss.x = canvas.width / 2 - boss.size / 2;
    boss.y = -boss.size;
    boss.speed = 0.8;
    boss.direction = 'down';
    boss.levelTimer = 0;
    boss.isBattleStarted = false;
    boss.animInterval = 200;
    boss.isChasing = false;
    boss.chaseCooldownTimer = 0;
    boss.isEnraged = false;
    boss.enrageCooldownTimer = 0;

    campaignSpawnQueue = [];
    if (levelNum === 3) {
        campaignEnemiesLeft = 10;
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 7; i++) campaignSpawnQueue.push('basic');
    } else if (levelNum === 4) {
        campaignEnemiesLeft = 10;
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('basic');
    } else if (levelNum === 5) {
        campaignEnemiesLeft = 15;
        for (let i = 0; i < 6; i++) campaignSpawnQueue.push('basic');
        for (let i = 0; i < 6; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('heavy');
    } else if (levelNum === 6) {
        campaignEnemiesLeft = 15;
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('basic');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('heavy');
    } else if (levelNum === 7) {
        campaignEnemiesLeft = 15;
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('basic');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('heavy');
        for (let i = 0; i < 2; i++) campaignSpawnQueue.push('emerald_heavy');
    } else if (levelNum === 8) {
        campaignEnemiesLeft = 15;
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('basic');
        for (let i = 0; i < 4; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 4; i++) campaignSpawnQueue.push('heavy');
        for (let i = 0; i < 4; i++) campaignSpawnQueue.push('emerald_heavy');
    } else if (levelNum === 9) {
        campaignEnemiesLeft = 20;
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('basic');
        for (let i = 0; i < 4; i++) campaignSpawnQueue.push('light');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('heavy');
        for (let i = 0; i < 5; i++) campaignSpawnQueue.push('emerald_heavy');
        for (let i = 0; i < 3; i++) campaignSpawnQueue.push('ruby_superheavy');
    } else if (levelNum === 10) {
        campaignEnemiesLeft = 1;
    } else {
        campaignEnemiesLeft = 10;
        for (let i = 0; i < 10; i++) campaignSpawnQueue.push('basic');
    }
    campaignSpawnQueue.sort(() => Math.random() - 0.5);

    bricks.length = 0;
    steelBlocks.length = 0;
    enemies.length = 0;
    bullets.length = 0;
    powerups.length = 0;
    explosions.length = 0;

    powerupSpawnTimer = 0;

    destroyedBasicEnemies = 0;
    destroyedLightEnemies = 0;
    destroyedHeavyEnemies = 0;
    destroyedEmeraldEnemies = 0;
    destroyedRubyEnemies = 0;
    
    isGameOver = false;
    gameOverPhase = 0;
    gameOverOpacity = 0;

    player.x = canvas.width / 2 - 16;
    player.y = canvas.height - 48;
    player.hp = 3;
    player.lives = 3;
    player.isUpgraded = false;
    player.speed = 2;
    player.bulletDamage = 1;
    player.shootCooldownMax = 400;
    player.shieldTimer = 5000;

    generateMap();
}

function triggerNukeEffect() {
    activeNukes.push({
        timer: 0,
        phase: 'waiting',
        nukeY: -64,
        flashOpacity: 0,
        shakeIntensity: 0
    });
}

function startSandbox() {
    gameState = 'sandbox';
    hasNukeSpawnedThisLevel = false;

    boss.active = false;
    activeNukes.length = 0;

    bricks.length = 0;
    steelBlocks.length = 0;
    enemies.length = 0;
    bullets.length = 0;
    powerups.length = 0;
    explosions.length = 0;

    destroyedBasicEnemies = 0;
    destroyedLightEnemies = 0;
    destroyedHeavyEnemies = 0;
    destroyedEmeraldEnemies = 0;
    destroyedRubyEnemies = 0;
    isGameOver = false;

    player.x = 160;
    player.y = 350;
    player.hp = 3;
    player.lives = 3;
    player.isUpgraded = false;
    player.shieldTimer = 5000;

    generateMap();
    for (let i = 0; i < MAX_ENEMIES; i++) {
        spawnEnemy();
    }
}

function startCampaign() {
    gameState = 'campaign';
    initLevel(1);
}

function nextLevel() {
    initLevel(currentLevel + 1);
}

let enemyRespawnTimer = 0;
const MAX_ENEMIES = 3;

function shoot(tank, isEnemy = false, isBoss = false) {
    const bulletSize = tank.bulletSize || 8;
    const bulletDamage = tank.bulletDamage || 1;
    
    let bx = tank.x + tank.size / 2 - bulletSize / 2;
    let by = tank.y + tank.size / 2 - bulletSize / 2;

    const forwardOffset = 12; 
    const rightOffset = 2;    

    if (tank.direction === 'up') {
        by -= forwardOffset;
        bx += rightOffset;
    } else if (tank.direction === 'down') {
        by += forwardOffset;
        bx -= rightOffset;
    } else if (tank.direction === 'left') {
        bx -= forwardOffset;
        by -= rightOffset;
    } else if (tank.direction === 'right') {
        bx += forwardOffset;
        by += rightOffset;
    }

    bullets.push({
        x: bx,
        y: by,
        size: bulletSize,
        speed: tank.bulletSpeed || 4,
        damage: bulletDamage,
        direction: tank.direction,
        isEnemy: isEnemy
    });

    playSoundEffect(soundShotBuffer, isBoss ? 0.6 : 1.0);
}

function shootBossDoubleBullets() {
    const bulletSize = 10;
    const bulletDamage = 1.5;
    const offsets = [-14, 14];

    offsets.forEach(offset => {
        let bx = boss.x + boss.size / 2 - bulletSize / 2;
        let by = boss.y + boss.size / 2 - bulletSize / 2;

        if (boss.direction === 'down') {
            bx += offset;
            by += 20;
        } else if (boss.direction === 'up') {
            bx += offset;
            by -= 20;
        } else if (boss.direction === 'left') {
            bx -= 20;
            by += offset;
        } else if (boss.direction === 'right') {
            bx += 20;
            by += offset;
        }

        bullets.push({
            x: bx,
            y: by,
            size: bulletSize,
            speed: 4.5,
            damage: bulletDamage,
            direction: boss.direction,
            isEnemy: true
        });
    });

    playSoundEffect(soundShotBuffer, 0.6);
}

function createExplosion(x, y, type) {
    explosions.push({
        x: x,
        y: y,
        type: type,
        frame: 0,
        timer: 0
    });

    if (type === 'small') {
        playSoundEffect(soundBoomBuffer, 1.2);
    } else if (type === 'big') {
        playSoundEffect(soundBoomBuffer, 0.85);
    }
}

function startEnemyMovement(enemy) {
    if (enemy.hp <= 0) return;

    if (powerups.length > 0 && Math.random() < 0.6) {
        const p = powerups[0];
        const dx = p.x - enemy.x;
        const dy = p.y - enemy.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            enemy.direction = dx > 0 ? 'right' : 'left';
        } else {
            enemy.direction = dy > 0 ? 'down' : 'up';
        }
    } else {
        let followChance = 0.7;
        if (enemy.type === 'light') followChance = 0.4;
        if (enemy.type === 'heavy') followChance = 0.8;
        if (enemy.isEmerald) followChance = 0.75;
        if (enemy.isRuby) followChance = 0.6;

        if (Math.random() < followChance && player.hp > 0) {
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;

            if (Math.abs(dx) > Math.abs(dy)) {
                enemy.direction = dx > 0 ? 'right' : 'left';
            } else {
                enemy.direction = dy > 0 ? 'down' : 'up';
            }
        } else {
            const directions = ['up', 'down', 'left', 'right'];
            enemy.direction = directions[getRandomInt(0, 3)];
        }
    }

    enemy.state = 'moving';
    enemy.actionTimer = 0;
    
    if (enemy.type === 'light') {
        enemy.actionDuration = getRandomInt(400, 1500);
    } else if (enemy.type === 'heavy' || enemy.type === 'emerald_heavy' || enemy.type === 'ruby_superheavy') {
        enemy.actionDuration = getRandomInt(1500, 4000);
    } else {
        enemy.actionDuration = getRandomInt(1000, 3000);
    }
}

function startEnemyIdle(enemy) {
    if (enemy.hp <= 0) return;
    enemy.state = 'idle';
    enemy.actionTimer = 0;

    if (enemy.type === 'light') {
        enemy.actionDuration = getRandomInt(150, 500);
    } else if (enemy.type === 'heavy' || enemy.type === 'emerald_heavy' || enemy.type === 'ruby_superheavy') {
        enemy.actionDuration = getRandomInt(400, 1200);
    } else {
        enemy.actionDuration = getRandomInt(300, 1000);
    }
}

function updateShield(entity, dt) {
    if (entity.shieldTimer > 0) {
        entity.shieldTimer -= dt;
        entity.shieldAnimTimer += dt;
        if (entity.shieldAnimTimer >= 35) {
            entity.shieldFrame = entity.shieldFrame === 0 ? 1 : 0;
            entity.shieldAnimTimer = 0;
        }
    }
}

const keys = {};
window.addEventListener('keydown', (e) => { 
    keys[e.code] = true; 

    if (e.code === 'Semicolon') {
        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];
            if (enemy.isRuby) destroyedRubyEnemies++;
            else if (enemy.isEmerald) destroyedEmeraldEnemies++;
            else if (enemy.type === 'light') destroyedLightEnemies++;
            else if (enemy.type === 'heavy') destroyedHeavyEnemies++;
            else destroyedBasicEnemies++;

            if (gameState === 'campaign') campaignEnemiesLeft--;

            createExplosion(enemy.x, enemy.y, 'big');
            enemies.splice(i, 1);
        }

        if (gameState === 'campaign' && campaignEnemiesLeft <= 0 && !isLevelWon) {
            isLevelWon = true;
            gameOverPhase = 1;
            gameOverTimer = 0;
        }
    }

    if (e.code === 'BracketRight') {
        gameState = 'campaign';
        initLevel(7);
    }

    if (e.code === 'BracketLeft') {
        gameState = 'campaign';
        initLevel(10);
    }

    if (e.code === 'Slash') {
        triggerNukeEffect();
    }

    if (gameState === 'campaign' && isLevelWon && gameOverPhase === 3 && currentLevel !== 10) {
        if (e.code === 'Space') {
            nextLevel();
        }
    }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function getCanvasMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

canvas.addEventListener('mousemove', (e) => {
    if (gameState !== 'menu') return;
    const mouse = getCanvasMousePos(e);

    menuButtons.campaign.isHovered = (
        mouse.x >= menuButtons.campaign.x &&
        mouse.x <= menuButtons.campaign.x + menuButtons.campaign.width &&
        mouse.y >= menuButtons.campaign.y - menuButtons.campaign.height &&
        mouse.y <= menuButtons.campaign.y
    );

    menuButtons.sandbox.isHovered = (
        mouse.x >= menuButtons.sandbox.x &&
        mouse.x <= menuButtons.sandbox.x + menuButtons.sandbox.width &&
        mouse.y >= menuButtons.sandbox.y - menuButtons.sandbox.height &&
        mouse.y <= menuButtons.sandbox.y
    );

    canvas.style.cursor = (menuButtons.campaign.isHovered || menuButtons.sandbox.isHovered) ? 'pointer' : 'default';
});

canvas.addEventListener('click', (e) => {
    if (gameState === 'menu') {
        if (menuButtons.sandbox.isHovered) {
            if (isSandboxUnlocked) {
                canvas.style.cursor = 'default';
                sandboxErrorTimer = 0;
                sandboxShakeTimer = 0;
                startSandbox();
            } else {
                sandboxShakeTimer = 300;
                sandboxErrorTimer = 2000;
            }
        } else if (menuButtons.campaign.isHovered) {
            canvas.style.cursor = 'default';
            startCampaign();
        }
    } else if (gameState === 'campaign' && isLevelWon && gameOverPhase === 3 && currentLevel !== 10) {
        nextLevel();
    }
});

function update() {
    const dt = 16.6;

    updateTankAudio();

    sirenAngle += 0.12;

    if (sandboxShakeTimer > 0) sandboxShakeTimer -= dt;
    if (sandboxErrorTimer > 0) sandboxErrorTimer -= dt;

    if (gameState === 'menu') return;

    if (gameState === 'campaign' && levelIntroPhase > 0) {
        levelIntroTimer += dt;
        if (levelIntroPhase === 1 && levelIntroTimer >= 1000) {
            if (currentLevel === 2 || currentLevel === 4 || currentLevel === 6 || currentLevel === 8) {
                levelIntroPhase = 0;
                for (let i = 0; i < MAX_ENEMIES; i++) {
                    spawnEnemy();
                }
            } else {
                levelIntroPhase = 2;
                levelIntroTimer = 0;
            }
        } else if (levelIntroPhase === 2 && levelIntroTimer >= 5000) {
            levelIntroPhase = 0;
            
            if (currentLevel !== 10) {
                for (let i = 0; i < MAX_ENEMIES; i++) {
                    spawnEnemy();
                }
            }
        }
        return;
    }

    if (gameState === 'campaign' && currentLevel === 10 && boss.active) {
        boss.levelTimer += dt;

        boss.animTimer += dt;
        if (boss.animTimer >= boss.animInterval) {
            boss.animFrame = boss.animFrame === 0 ? 1 : 0;
            boss.animTimer = 0;
        }

        if (boss.levelTimer >= 5000 && boss.levelTimer < 9000) {
            const targetY = canvas.height / 2 - 80;
            if (boss.y < targetY) {
                boss.y += 0.8;
            }
        }

        if (boss.levelTimer >= 11000) {
            boss.isBattleStarted = true;
        }

        if (boss.isBattleStarted && player.hp > 0) {
            if (boss.chaseCooldownTimer > 0) boss.chaseCooldownTimer -= dt;
            if (boss.enrageCooldownTimer > 0) boss.enrageCooldownTimer -= dt;

            if (!boss.isEnraged && boss.enrageCooldownTimer <= 0 && Math.random() < 0.005) {
                boss.isEnraged = true;
                boss.enrageTimer = 0;
                boss.enrageDuration = getRandomInt(3000, 5000);
                boss.animInterval = 25;
                boss.speed = 3.5;
            }

            if (boss.isEnraged) {
                boss.enrageTimer += dt;
                boss.moveTimer += dt;

                if (boss.moveTimer >= boss.moveDuration) {
                    const dirs = ['up', 'down', 'left', 'right'];
                    boss.direction = dirs[getRandomInt(0, 3)];
                    boss.moveTimer = 0;
                    boss.moveDuration = getRandomInt(200, 600);
                }

                if (boss.enrageTimer >= boss.enrageDuration) {
                    boss.isEnraged = false;
                    boss.animInterval = 200;
                    boss.speed = 0.8;
                    boss.enrageCooldownTimer = 10000;
                }
            } 
            else if (!boss.isChasing && boss.chaseCooldownTimer <= 0 && Math.random() < 0.008) {
                boss.isChasing = true;
                boss.chaseTimer = 0;
                boss.chaseDuration = getRandomInt(2000, 5000);
                boss.speed = 1.2;
            } else if (boss.isChasing) {
                boss.chaseTimer += dt;

                const dx = player.x - boss.x;
                const dy = player.y - boss.y;

                if (Math.abs(dx) > Math.abs(dy)) {
                    boss.direction = dx > 0 ? 'right' : 'left';
                } else {
                    boss.direction = dy > 0 ? 'down' : 'up';
                }

                if (boss.chaseTimer >= boss.chaseDuration) {
                    boss.isChasing = false;
                    boss.speed = 0.8;
                    boss.chaseCooldownTimer = 8000;
                }
            } else {
                boss.moveTimer += dt;
                if (boss.moveTimer >= boss.moveDuration) {
                    const dirs = ['up', 'down', 'left', 'right'];
                    boss.direction = dirs[getRandomInt(0, 3)];
                    boss.moveTimer = 0;
                    boss.moveDuration = getRandomInt(1500, 3000);
                }
            }

            if (boss.direction === 'up') boss.y -= boss.speed;
            if (boss.direction === 'down') boss.y += boss.speed;
            if (boss.direction === 'left') boss.x -= boss.speed;
            if (boss.direction === 'right') boss.x += boss.speed;

            boss.x = Math.max(10, Math.min(canvas.width - boss.size - 10, boss.x));
            boss.y = Math.max(10, Math.min(canvas.height - boss.size - 10, boss.y));

            if (boss.shootCooldown > 0) boss.shootCooldown -= dt;

            const shouldShoot = boss.isEnraged ? (Math.random() < 0.08) : (Math.random() < 0.03);
            if (shouldShoot && boss.shootCooldown <= 0) {
                shootBossDoubleBullets();
                boss.shootCooldown = boss.isEnraged ? 300 : boss.shootCooldownMax;
            }

            if (checkCollision(boss, player)) {
                if (player.shieldTimer <= 0) {
                    player.hp -= 1;
                    if (player.hp <= 0) {
                        player.lives -= 1;
                        createExplosion(player.x, player.y, 'big');
                    }
                }

                if (boss.isEnraged) {
                    player.shieldTimer = 2000;
                }

                if (boss.direction === 'down') player.y += 40;
                else if (boss.direction === 'up') player.y -= 40;
                else if (boss.direction === 'right') player.x += 40;
                else if (boss.direction === 'left') player.x -= 40;

                player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));
                player.y = Math.max(0, Math.min(canvas.height - player.size, player.y));
            }
        }
    }

    currentFlashOpacity = 0;
    currentShakeIntensity = 0;

    for (let i = activeNukes.length - 1; i >= 0; i--) {
        const nuke = activeNukes[i];
        nuke.timer += dt;

        if (nuke.phase === 'waiting') {
            if (nuke.timer >= 2000) {
                nuke.phase = 'falling';
                nuke.timer = 0;
                nuke.nukeY = -64;
            }
        } else if (nuke.phase === 'falling') {
            const targetY = canvas.height / 2 - 32;
            nuke.nukeY += 12;

            if (nuke.nukeY >= targetY) {
                nuke.phase = 'blinding';
                nuke.timer = 0;

                // Звук взрыва ядерки через громкий метод[cite: 9]
                playLoudSoundEffect(soundNukeBoomBuffer, 3.0);

                if (currentLevel === 10 && boss.active) {
                    boss.hp -= 10;
                    createExplosion(boss.x + 10, boss.y + 10, 'big');
                    if (boss.hp <= 0) {
                        boss.active = false;
                        createExplosion(boss.x, boss.y, 'big');
                        isSandboxUnlocked = true; 
                        isLevelWon = true;
                        gameOverPhase = 1;
                        gameOverTimer = 0;
                    }
                } else {
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        const enemy = enemies[j];
                        if (enemy.isRuby) destroyedRubyEnemies++;
                        else if (enemy.isEmerald) destroyedEmeraldEnemies++;
                        else if (enemy.type === 'light') destroyedLightEnemies++;
                        else if (enemy.type === 'heavy') destroyedHeavyEnemies++;
                        else destroyedBasicEnemies++;

                        if (gameState === 'campaign') campaignEnemiesLeft--;

                        createExplosion(enemy.x, enemy.y, 'big');
                        enemies.splice(j, 1);
                    }

                    if (gameState === 'campaign' && campaignEnemiesLeft <= 0 && !isLevelWon) {
                        isLevelWon = true;
                        gameOverPhase = 1;
                        gameOverTimer = 0;
                    }
                }
            }
        } else if (nuke.phase === 'blinding') {
            const progress = Math.min(1, nuke.timer / 200);
            nuke.flashOpacity = progress;

            if (progress >= 1) {
                nuke.phase = 'fading';
                nuke.timer = 0;
            }
        } else if (nuke.phase === 'fading') {
            const duration = 5000;
            const progress = Math.min(1, nuke.timer / duration);
            nuke.flashOpacity = 1 - progress;
            nuke.shakeIntensity = (1 - progress) * 15;

            if (progress >= 1) {
                activeNukes.splice(i, 1);
                continue;
            }
        }

        if (nuke.flashOpacity > currentFlashOpacity) {
            currentFlashOpacity = nuke.flashOpacity;
        }
        if (nuke.shakeIntensity > currentShakeIntensity) {
            currentShakeIntensity = nuke.shakeIntensity;
        }
    }

    if (gameState === 'sandbox' || (gameState === 'campaign' && currentLevel >= 5)) {
        powerupSpawnTimer += dt;
        if (powerupSpawnTimer >= POWERUP_SPAWN_INTERVAL) {
            spawnPowerup();
            powerupSpawnTimer = 0;
        }
    }

    if (player.hp > 0) {
        updateShield(player, dt);

        player.isMoving = false;
        const oldX = player.x;
        const oldY = player.y;

        if (keys['ArrowUp'] || keys['KeyW']) {
            player.y -= player.speed;
            player.direction = 'up';
            player.isMoving = true;
        } else if (keys['ArrowDown'] || keys['KeyS']) {
            player.y += player.speed;
            player.direction = 'down';
            player.isMoving = true;
        } else if (keys['ArrowLeft'] || keys['KeyA']) {
            player.x -= player.speed;
            player.direction = 'left';
            player.isMoving = true;
        } else if (keys['ArrowRight'] || keys['KeyD']) {
            player.x += player.speed;
            player.direction = 'right';
            player.isMoving = true;
        }

        if (isCollidingWithBlocks(player)) {
            player.x = oldX;
            player.y = oldY;
        }

        for (let i = powerups.length - 1; i >= 0; i--) {
            if (checkCollision(player, powerups[i])) {
                const p = powerups[i];
                powerups.splice(i, 1);

                if (p.type === 'nuke') {
                    // Звук подбора ядерки
                    playSoundEffect(soundNukeUpgradeBuffer, 1.0);
                    triggerNukeEffect();
                } else {
                    // Звук подбора апгрейда танка
                    playSoundEffect(soundTankUpgradeBuffer, 1.0);
                    player.isUpgraded = true;
                    player.speed = 2.6;
                    player.bulletDamage = 1.5;
                    player.shootCooldownMax = 280;
                    createExplosion(player.x, player.y, 'small');
                }
            }
        }

        if (player.shootCooldown > 0) {
            player.shootCooldown -= dt;
        }
        if (keys['Space'] && player.shootCooldown <= 0 && !isLevelWon) {
            shoot(player, false, false);
            player.shootCooldown = player.shootCooldownMax;
        }

        if (player.isMoving) {
            player.animTimer += dt;
            if (player.animTimer >= 50) {
                player.animFrame = player.animFrame === 0 ? 1 : 0;
                player.animTimer = 0;
            }
        } else {
            player.animTimer = 0;
            player.animFrame = 0;
        }

        player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));
        player.y = Math.max(0, Math.min(canvas.height - player.size, player.y));
    } else {
        if (player.lives > 0) {
            player.respawnTimer += dt;
            if (player.respawnTimer >= 3000) {
                const spawnX = currentLevel === 10 ? canvas.width / 2 - 16 : 160;
                const spawnY = currentLevel === 10 ? canvas.height - 48 : 350;
                const safeSpawn = getSafeSpawnPoint(spawnX, spawnY, player.size);
                player.x = safeSpawn.x;
                player.y = safeSpawn.y;
                player.hp = 3;
                player.direction = 'up';
                player.shieldTimer = 5000;
                player.respawnTimer = 0;
                player.isUpgraded = false;
                player.speed = 2;
                player.bulletDamage = 1;
                player.shootCooldownMax = 400;
            }
        } else if (!isGameOver) {
            isGameOver = true;
            gameOverPhase = 1;
            gameOverTimer = 0;
        }
    }

    if (isGameOver || isLevelWon) {
        gameOverTimer += dt;
        if (gameOverPhase === 1 && gameOverTimer >= 1000) {
            gameOverPhase = 2;
            gameOverTimer = 0;
        } else if (gameOverPhase === 2) {
            gameOverOpacity = Math.min(1, gameOverTimer / 1000);
            if (gameOverOpacity >= 1) {
                gameOverPhase = 3;
                gameOverTimer = 0;
            }
        } else if (gameOverPhase === 3) {
            gameOverOpacity = 1;

            if (currentLevel === 10 && isLevelWon) {
                isSandboxUnlocked = true; 
                if (gameOverTimer >= 5000) {
                    showSandboxUnlockedNotice = true;
                    gameState = 'menu';
                }
            }
        }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (enemy.hp <= 0) continue;

        updateShield(enemy, dt);
        enemy.actionTimer += dt;

        if (enemy.shootCooldown > 0) {
            enemy.shootCooldown -= dt;
        }

        for (let pIdx = powerups.length - 1; pIdx >= 0; pIdx--) {
            if (checkCollision(enemy, powerups[pIdx])) {
                powerups.splice(pIdx, 1);
                
                const allTypes = ['basic', 'light', 'heavy', 'emerald_heavy', 'ruby_superheavy'].filter(t => t !== enemy.type);
                const newType = allTypes[getRandomInt(0, allTypes.length - 1)];
                configureEnemyType(enemy, newType);
                
                createExplosion(enemy.x, enemy.y, 'big');
                break;
            }
        }

        if (enemy.isSmart) {
            if (Math.random() < 0.02) { 
                bullets.forEach(b => {
                    if (!b.isEnemy) {
                        const isBulletHeadingX = Math.abs(b.x - enemy.x) < 40;
                        const isBulletHeadingY = Math.abs(b.y - enemy.y) < 40;
                        
                        if (isBulletHeadingX || isBulletHeadingY) {
                            const dodgeDirs = (b.direction === 'up' || b.direction === 'down') 
                                ? ['left', 'right'] 
                                : ['up', 'down'];
                            enemy.direction = dodgeDirs[getRandomInt(0, 1)];
                        }
                    }
                });
            }

            if (Math.random() < 0.03) {
                const deltaX = player.x - enemy.x;
                const deltaY = player.y - enemy.y;

                if (Math.abs(deltaX) < 20) {
                    enemy.direction = deltaY > 0 ? 'down' : 'up';
                } else if (Math.abs(deltaY) < 20) {
                    enemy.direction = deltaX > 0 ? 'right' : 'left';
                }
            }
        }

        const alignedX = Math.abs(enemy.x - player.x) < player.size / 2;
        const alignedY = Math.abs(enemy.y - player.y) < player.size / 2;

        let hasLineOfSight = false;
        if (alignedX && enemy.direction === 'up' && enemy.y > player.y) hasLineOfSight = true;
        if (alignedX && enemy.direction === 'down' && enemy.y < player.y) hasLineOfSight = true;
        if (alignedY && enemy.direction === 'left' && enemy.x > player.x) hasLineOfSight = true;
        if (alignedY && enemy.direction === 'right' && enemy.x < player.x) hasLineOfSight = true;

        const shootProbability = enemy.isSmart ? 0.03 : 0.02;
        if ((hasLineOfSight || Math.random() < shootProbability) && enemy.shootCooldown <= 0 && player.hp > 0) {
            shoot(enemy, true, false);
            enemy.shootCooldown = enemy.shootCooldownMax || 800;
        }

        if (enemy.state === 'moving') {
            const oldEnemyX = enemy.x;
            const oldEnemyY = enemy.y;

            if (enemy.direction === 'up') enemy.y -= enemy.speed;
            if (enemy.direction === 'down') enemy.y += enemy.speed;
            if (enemy.direction === 'left') enemy.x -= enemy.speed;
            if (enemy.direction === 'right') enemy.x += enemy.speed;

            if (isCollidingWithBlocks(enemy)) {
                enemy.x = oldEnemyX;
                enemy.y = oldEnemyY;
                startEnemyMovement(enemy);
            }

            if (enemy.type !== 'light') {
                let animDelay = 50;
                if (enemy.type === 'heavy' || enemy.type === 'emerald_heavy') animDelay = 75;
                if (enemy.type === 'ruby_superheavy') animDelay = 150;

                enemy.animTimer += dt;
                if (enemy.animTimer >= animDelay) {
                    enemy.animFrame = enemy.animFrame === 0 ? 1 : 0;
                    enemy.animTimer = 0;
                }
            }

            if (enemy.actionTimer >= enemy.actionDuration) {
                startEnemyIdle(enemy);
            }
        } else if (enemy.state === 'idle') {
            enemy.animTimer = 0;
            enemy.animFrame = 0;

            if (enemy.actionTimer >= enemy.actionDuration) {
                startEnemyMovement(enemy);
            }
        }

        enemy.x = Math.max(0, Math.min(canvas.width - enemy.size, enemy.x));
        enemy.y = Math.max(0, Math.min(canvas.height - enemy.size, enemy.y));
    }

    if (currentLevel !== 10) {
        if (gameState === 'sandbox') {
            if (enemies.length < MAX_ENEMIES) {
                enemyRespawnTimer += dt;
                if (enemyRespawnTimer >= 2000) {
                    spawnEnemy();
                    enemyRespawnTimer = 0;
                }
            }
        } else if (gameState === 'campaign') {
            const activeEnemiesCount = enemies.length;
            const totalEnemiesLeftToSpawn = campaignEnemiesLeft - activeEnemiesCount;

            if (activeEnemiesCount < MAX_ENEMIES && totalEnemiesLeftToSpawn > 0) {
                enemyRespawnTimer += dt;
                if (enemyRespawnTimer >= 2000) {
                    spawnEnemy();
                    enemyRespawnTimer = 0;
                }
            }
        }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (b.direction === 'up') b.y -= b.speed;
        if (b.direction === 'down') b.y += b.speed;
        if (b.direction === 'left') b.x -= b.speed;
        if (b.direction === 'right') b.x += b.speed;

        if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
            createExplosion(b.x - 4, b.y - 4, 'small');
            bullets.splice(i, 1);
            continue;
        }

        let hitSteel = false;
        for (let steel of steelBlocks) {
            if (checkCollision(b, steel)) {
                playSoundEffect(soundBricksBuffer, 1.0);
                createExplosion(b.x - 4, b.y - 4, 'small');
                bullets.splice(i, 1);
                hitSteel = true;
                break;
            }
        }
        if (hitSteel) continue;

        let hitBrick = false;
        for (let j = bricks.length - 1; j >= 0; j--) {
            const brick = bricks[j];
            if (checkCollision(b, brick)) {
                brick.hp -= b.damage || 1;
                playSoundEffect(soundBricksBuffer, 1.0);
                createExplosion(b.x - 4, b.y - 4, 'small');
                if (brick.hp <= 0) {
                    bricks.splice(j, 1);
                }
                bullets.splice(i, 1);
                hitBrick = true;
                break;
            }
        }
        if (hitBrick) continue;

        if (b.isEnemy && player.hp > 0 && checkCollision(b, player)) {
            if (player.shieldTimer <= 0) {
                player.hp -= b.damage || 1;
                if (player.hp <= 0) {
                    player.lives -= 1;
                    createExplosion(player.x, player.y, 'big');
                } else {
                    createExplosion(player.x, player.y, 'small');
                }
            } else {
                createExplosion(b.x - 4, b.y - 4, 'small');
            }
            bullets.splice(i, 1);
            continue;
        }

        if (!b.isEnemy) {
            if (currentLevel === 10 && boss.active && checkCollision(b, boss)) {
                boss.hp -= 0.5;
                createExplosion(b.x - 4, b.y - 4, 'small');
                bullets.splice(i, 1);

                if (boss.hp <= 0) {
                    boss.active = false;
                    createExplosion(boss.x, boss.y, 'big');
                    isSandboxUnlocked = true; 
                    isLevelWon = true;
                    gameOverPhase = 1;
                    gameOverTimer = 0;
                }
                continue;
            }

            let hitEnemy = false;
            for (let j = enemies.length - 1; j >= 0; j--) {
                const enemy = enemies[j];
                if (enemy.hp > 0 && checkCollision(b, enemy)) {
                    if (enemy.shieldTimer <= 0) {
                        enemy.hp -= b.damage || 1;
                        if (enemy.hp <= 0) {
                            if (enemy.isRuby) {
                                destroyedRubyEnemies++;
                            } else if (enemy.isEmerald) {
                                destroyedEmeraldEnemies++;
                            } else if (enemy.type === 'light') {
                                destroyedLightEnemies++;
                            } else if (enemy.type === 'heavy') {
                                destroyedHeavyEnemies++;
                            } else {
                                destroyedBasicEnemies++;
                            }

                            if (gameState === 'campaign') {
                                campaignEnemiesLeft--;
                                if (campaignEnemiesLeft <= 0 && !isLevelWon) {
                                    isLevelWon = true;
                                    gameOverPhase = 1;
                                    gameOverTimer = 0;
                                }
                            }

                            createExplosion(enemy.x, enemy.y, 'big');
                            enemies.splice(j, 1);
                        } else {
                            createExplosion(enemy.x, enemy.y, 'small');
                        }
                    } else {
                        createExplosion(b.x - 4, b.y - 4, 'small');
                    }
                    bullets.splice(i, 1);
                    hitEnemy = true;
                    break;
                }
            }
            if (hitEnemy) continue;
        }
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        ex.timer += dt;

        if (ex.type === 'small') {
            if (ex.timer >= 50) {
                ex.frame++;
                ex.timer = 0;
                if (ex.frame >= 3) explosions.splice(i, 1);
            }
        } else if (ex.type === 'big') {
            if (ex.timer >= 100) {
                ex.frame++;
                ex.timer = 0;
                if (ex.frame >= 2) explosions.splice(i, 1);
            }
        }
    }
}

function drawTank(x, y, size, direction, sprite) {
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);

    let angle = 0;
    if (direction === 'down') angle = Math.PI;
    if (direction === 'left') angle = -Math.PI / 2;
    if (direction === 'right') angle = Math.PI / 2;
    ctx.rotate(angle);

    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    ctx.restore();
}

function drawShield(x, y, size, frame) {
    const shieldData = shieldImages[frame];
    if (shieldData && shieldData.loaded) {
        ctx.drawImage(shieldData.image, x, y, size, size);
    }
}

function drawSiren(x, y, angle) {
    ctx.save();
    const size = 96;
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(angle);
    if (isSirenLoaded) {
        ctx.drawImage(sirenSprite, -size / 2, -size / 2, size, size);
    } else {
        ctx.fillStyle = '#00FFFF';
        ctx.fillRect(-size / 2, -size / 2, size, size);
    }
    ctx.restore();
}

function drawBullet(bullet) {
    ctx.save();
    ctx.translate(bullet.x + bullet.size / 2, bullet.y + bullet.size / 2);

    let angle = 0;
    if (bullet.direction === 'down') angle = Math.PI;
    if (bullet.direction === 'left') angle = -Math.PI / 2;
    if (bullet.direction === 'right') angle = Math.PI / 2;
    ctx.rotate(angle);

    const renderSize = bullet.size > 8 ? 20 : 16;
    ctx.drawImage(bulletSprite, -bullet.size / 2, -bullet.size / 2, renderSize, renderSize);
    ctx.restore();
}

function renderMenu() {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();

    ctx.textAlign = 'left';
    ctx.font = '7px "Press Start 2P", monospace, sans-serif';
    ctx.fillStyle = '#AAAAAA';
    ctx.fillText('Управление - WASD', 10, 20);
    ctx.fillText('стрелять - пробел', 10, 32);

    if (isSandboxUnlocked) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#00FF00';
        ctx.fillText('Читы:', canvas.width - 10, 20);
        ctx.fillText('"]" - телепортация на 7 лвл', canvas.width - 10, 32);
        ctx.fillText('"[" - телепортация на 10 лвл', canvas.width - 10, 44);
        ctx.fillText('";" - взорвать всех врагов', canvas.width - 10, 56);
        ctx.fillText('"." - заспавнить ядерку', canvas.width - 10, 68);
    }

    ctx.textAlign = 'center';
    ctx.font = '22px "Press Start 2P", monospace, sans-serif';
    ctx.fillStyle = '#FF2222';
    ctx.fillText('Battle city', canvas.width / 2, 100);
    ctx.fillText('Remake', canvas.width / 2, 135);

    ctx.font = '16px "Press Start 2P", monospace, sans-serif';

    const campaignText = menuButtons.campaign.text;
    menuButtons.campaign.width = ctx.measureText(campaignText).width;
    menuButtons.campaign.x = (canvas.width - menuButtons.campaign.width) / 2;
    
    ctx.fillStyle = menuButtons.campaign.isHovered ? '#FFFFFF' : '#888888';
    ctx.fillText(campaignText, canvas.width / 2, menuButtons.campaign.y);

    const sandboxText = menuButtons.sandbox.text;
    menuButtons.sandbox.width = ctx.measureText(sandboxText).width;
    
    let sandboxXOffset = 0;
    if (sandboxShakeTimer > 0) {
        sandboxXOffset = (Math.random() - 0.5) * 8;
    }
    menuButtons.sandbox.x = (canvas.width - menuButtons.sandbox.width) / 2 + sandboxXOffset;

    ctx.fillStyle = menuButtons.sandbox.isHovered ? '#FFFFFF' : '#888888';
    ctx.fillText(sandboxText, canvas.width / 2 + sandboxXOffset, menuButtons.sandbox.y);

    if (sandboxErrorTimer > 0 && !isSandboxUnlocked) {
        ctx.font = '9px "Press Start 2P", monospace, sans-serif';
        ctx.fillStyle = '#FF2222';
        ctx.fillText('В разработке!', canvas.width / 2, menuButtons.sandbox.y + 30);
    }

    if (showSandboxUnlockedNotice) {
        ctx.font = '8px "Press Start 2P", monospace, sans-serif';
        ctx.fillStyle = '#00FF00';
        ctx.fillText('теперь вы можете опробовать читы', canvas.width / 2, canvas.height - 40);
    }

    ctx.restore();
}

function renderCampaignIntro() {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';

    if (levelIntroPhase === 1) {
        ctx.font = '20px "Press Start 2P", monospace, sans-serif';
        ctx.fillText(`Lvl ${currentLevel}`, canvas.width / 2, canvas.height / 2);
    } else if (levelIntroPhase === 2) {
        const startY = canvas.height / 2 - 30;
        const iconSize = 24;

        if (currentLevel === 10) {
            if (isBossSiluetLoaded) {
                ctx.drawImage(bossSiluetSprite, canvas.width / 2 - 24, startY - 40, 48, 48);
            }
            ctx.font = '6px "Press Start 2P", monospace, sans-serif';
            ctx.fillText("Кситоновый танк - эксперементальный танк,", canvas.width / 2, startY + 30);
            ctx.fillText("сплав обсидиана и карбона.", canvas.width / 2, startY + 45);
            ctx.fillText("Создан для того чтобы уничтожить вас.", canvas.width / 2, startY + 60);
        } else {
            ctx.font = '7px "Press Start 2P", monospace, sans-serif';
            if (currentLevel === 1) {
                if (isEnemy1Loaded) {
                    ctx.drawImage(enemySprite1, canvas.width / 2 - iconSize / 2, startY, iconSize, iconSize);
                }
                ctx.fillText("Железный танк - Обычный танк,", canvas.width / 2, startY + 45);
                ctx.fillText("имеет такие же характеристики", canvas.width / 2, startY + 60);
                ctx.fillText("как и у вас.", canvas.width / 2, startY + 75);
            } else if (currentLevel === 3) {
                if (isLightEnemyLoaded) {
                    ctx.drawImage(lightEnemySprite, canvas.width / 2 - iconSize / 2, startY, iconSize, iconSize);
                }
                ctx.fillText("Легкий танк - быстрый и", canvas.width / 2, startY + 45);
                ctx.fillText("не предсказуемый, но броня", canvas.width / 2, startY + 60);
                ctx.fillText("слишком тонка.", canvas.width / 2, startY + 75);
            } else if (currentLevel === 5) {
                if (isHeavyEnemy1Loaded) {
                    ctx.drawImage(heavyEnemySprite1, canvas.width / 2 - iconSize / 2, startY, iconSize, iconSize);
                }
                ctx.fillText("Тяжёлый танк - Прочный, имеет", canvas.width / 2, startY + 45);
                ctx.fillText("сильные снаряды, но", canvas.width / 2, startY + 60);
                ctx.fillText("медлителен.", canvas.width / 2, startY + 75);
            } else if (currentLevel === 7) {
                if (isEmeraldHeavy1Loaded) {
                    ctx.drawImage(emeraldHeavyEnemySprite1, canvas.width / 2 - iconSize / 2, startY, iconSize, iconSize);
                }
                ctx.fillText("Изумрудный тяжёлый танк - имеет", canvas.width / 2, startY + 40);
                ctx.fillText("более хрупкую броню, но более лёгкую.", canvas.width / 2, startY + 55);
                ctx.fillText("Менее предсказуем, может целенаправленно", canvas.width / 2, startY + 70);
                ctx.fillText("следовать за игроком чтобы его убить.", canvas.width / 2, startY + 85);
            } else if (currentLevel === 9) {
                if (isEmeraldHeavy1Loaded) {
                    ctx.drawImage(rubySuperHeavySprite1, canvas.width / 2 - iconSize / 2, startY, iconSize, iconSize);
                }
                ctx.fillText("Рубиновый сверхтяж: имеет огромную", canvas.width / 2, startY + 45);
                ctx.fillText("защиту и урон, но невероятно", canvas.width / 2, startY + 60);
                ctx.fillText("медлителен.", canvas.width / 2, startY + 75);
            }
        }
    }

    ctx.restore();
}

function render() {
    if (gameState === 'menu') {
        renderMenu();
        return;
    }

    if (gameState === 'campaign' && levelIntroPhase > 0) {
        renderCampaignIntro();
        return;
    }

    ctx.save();

    if (currentShakeIntensity > 0) {
        const shakeX = (Math.random() - 0.5) * currentShakeIntensity;
        const shakeY = (Math.random() - 0.5) * currentShakeIntensity;
        ctx.translate(shakeX, shakeY);
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (currentLevel === 10) {
        drawSiren(0, 0, sirenAngle);
        drawSiren(canvas.width - 96, 0, sirenAngle);
    }

    steelBlocks.forEach(steel => {
        if (isSteelLoaded) {
            ctx.drawImage(steelSprite, steel.x, steel.y, steel.size, steel.size);
        } else {
            ctx.fillStyle = '#708090';
            ctx.fillRect(steel.x, steel.y, steel.size, steel.size);
        }
    });

    bricks.forEach(brick => {
        let frameIndex = 0;
        if (brick.hp === 2) frameIndex = 1;
        if (brick.hp === 1) frameIndex = 2;

        const brickData = brickImages[frameIndex];
        if (brickData && brickData.loaded) {
            ctx.drawImage(brickData.image, brick.x, brick.y, brick.size, brick.size);
        } else {
            ctx.fillStyle = '#B22222';
            ctx.fillRect(brick.x, brick.y, brick.size, brick.size);
        }
    });

    powerups.forEach(p => {
        if (p.type === 'nuke') {
            if (isNukeUpgradeLoaded) {
                ctx.drawImage(nukeUpgradeSprite, p.x, p.y, p.size, p.size);
            } else {
                ctx.fillStyle = '#FF0055';
                ctx.fillRect(p.x, p.y, p.size, p.size);
            }
        } else {
            if (isUpgradeLoaded) {
                ctx.drawImage(upgradeSprite, p.x, p.y, p.size, p.size);
            } else {
                ctx.fillStyle = '#00FFFF';
                ctx.fillRect(p.x, p.y, p.size, p.size);
            }
        }
    });

    if (currentLevel === 10 && boss.active) {
        let bSprite = boss.animFrame === 0 ? bossSprite1 : bossSprite2;
        let isLoaded = boss.animFrame === 0 ? isBoss1Loaded : isBoss2Loaded;

        if (isLoaded) {
            drawTank(boss.x, boss.y, boss.size, boss.direction, bSprite);
        } else {
            ctx.fillStyle = boss.isEnraged ? '#FF0000' : '#8B0000';
            ctx.fillRect(boss.x, boss.y, boss.size, boss.size);
        }

        if (boss.isBattleStarted) {
            ctx.fillStyle = '#333333';
            ctx.fillRect(canvas.width / 2 - 50, 10, 100, 6);
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(canvas.width / 2 - 50, 10, Math.max(0, (boss.hp / boss.maxHp) * 100), 6);
        }
    }

    if (player.hp > 0) {
        let playerSprite;
        let isLoaded = false;

        if (player.isUpgraded) {
            playerSprite = player.animFrame === 0 ? playerUpgradedSprite1 : playerUpgradedSprite2;
            isLoaded = player.animFrame === 0 ? isPlayerUpgraded1Loaded : isPlayerUpgraded2Loaded;
        } else {
            playerSprite = player.animFrame === 0 ? playerSprite1 : playerSprite2;
            isLoaded = player.animFrame === 0 ? isPlayer1Loaded : isPlayer2Loaded;
        }

        if (isLoaded) {
            drawTank(player.x, player.y, player.size, player.direction, playerSprite);
        } else {
            ctx.fillStyle = player.isUpgraded ? '#00FFFF' : '#00FF00';
            ctx.fillRect(player.x, player.y, player.size, player.size);
        }

        if (player.shieldTimer > 0) {
            drawShield(player.x, player.y, player.size, player.shieldFrame);
        }
    }

    enemies.forEach(enemy => {
        if (enemy.hp > 0) {
            let enemySprite;
            let isLoaded = false;

            if (enemy.type === 'light') {
                enemySprite = lightEnemySprite;
                isLoaded = isLightEnemyLoaded;
            } else if (enemy.type === 'heavy') {
                enemySprite = enemy.animFrame === 0 ? heavyEnemySprite1 : heavyEnemySprite2;
                isLoaded = enemy.animFrame === 0 ? isHeavyEnemy1Loaded : isHeavyEnemy2Loaded;
            } else if (enemy.type === 'emerald_heavy') {
                enemySprite = enemy.animFrame === 0 ? emeraldHeavyEnemySprite1 : emeraldHeavyEnemySprite2;
                isLoaded = enemy.animFrame === 0 ? isEmeraldHeavy1Loaded : isEmeraldHeavy2Loaded;
            } else if (enemy.type === 'ruby_superheavy') {
                enemySprite = enemy.animFrame === 0 ? rubySuperHeavySprite1 : rubySuperHeavySprite2;
                isLoaded = enemy.animFrame === 0 ? isRubySuperHeavy1Loaded : isRubySuperHeavy2Loaded;
            } else {
                enemySprite = enemy.animFrame === 0 ? enemySprite1 : enemySprite2;
                isLoaded = enemy.animFrame === 0 ? isEnemy1Loaded : isEnemy2Loaded;
            }

            if (isLoaded) {
                drawTank(enemy.x, enemy.y, enemy.size, enemy.direction, enemySprite);
            } else {
                let color = '#FF0000';
                if (enemy.type === 'light') color = '#FFCC00';
                if (enemy.type === 'heavy') color = '#880000';
                if (enemy.isEmerald) color = '#50C878';
                if (enemy.isRuby) color = '#9B111E';
                ctx.fillStyle = color;
                ctx.fillRect(enemy.x, enemy.y, enemy.size, enemy.size);
            }

            if (enemy.shieldTimer > 0) {
                drawShield(enemy.x, enemy.y, enemy.size, enemy.shieldFrame);
            }
        }
    });

    bullets.forEach(b => {
        if (isBulletLoaded) {
            drawBullet(b);
        } else {
            ctx.fillStyle = '#FFFF00';
            ctx.fillRect(b.x, b.y, b.size, b.size);
        }
    });

    explosions.forEach(ex => {
        if (ex.type === 'small') {
            const boomData = smallBoomImages[ex.frame];
            const size = 36;
            if (boomData && boomData.loaded) {
                ctx.drawImage(boomData.image, ex.x - (size / 2 - 4), ex.y - (size / 2 - 4), size, size);
            }
        } else if (ex.type === 'big') {
            const boomData = bigBoomImages[ex.frame];
            const size = 64;
            if (boomData && boomData.loaded) {
                ctx.drawImage(boomData.image, ex.x - (size - 32) / 2, ex.y - (size - 32) / 2, size, size);
            }
        }
    });

    activeNukes.forEach(nuke => {
        if (nuke.phase === 'falling') {
            const nukeX = canvas.width / 2 - 32;
            if (isNukeLoaded) {
                ctx.drawImage(nukeSprite, nukeX, nuke.nukeY, 64, 64);
            } else {
                ctx.fillStyle = '#FFBB00';
                ctx.fillRect(nukeX, nuke.nukeY, 64, 64);
            }
        }
    });

    if (currentFlashOpacity > 0) {
        const alpha = currentFlashOpacity;
        const red = 255;
        const green = Math.floor(220 + 35 * alpha);
        const blue = Math.floor(220 * alpha);

        ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${Math.max(0.05, alpha)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (gameOverPhase >= 2) {
        ctx.fillStyle = `rgba(30, 30, 30, ${gameOverOpacity})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (gameOverPhase === 3) {
            ctx.save();
            ctx.textAlign = 'center';

            ctx.font = '24px "Press Start 2P", monospace, sans-serif';
            
            if (isLevelWon) {
                ctx.fillStyle = '#00FF00';
                if (currentLevel === 10) {
                    ctx.fillText('Кситон повержен!', canvas.width / 2, canvas.height / 2 - 20);
                } else {
                    ctx.fillText('Лвл пройден.', canvas.width / 2, canvas.height / 2 - 100);
                }
            } else {
                ctx.fillStyle = '#FF2222';
                ctx.fillText('Вы проиграли!', canvas.width / 2, canvas.height / 2 - 100);
            }

            ctx.font = '12px "Press Start 2P", monospace, sans-serif';
            ctx.fillStyle = '#FFFFFF';

            const iconSize = 20;

            const renderLine = (text, sprite, isLoaded, y) => {
                const textWidth = ctx.measureText(text).width;
                const totalWidth = isLoaded ? textWidth + 10 + iconSize : textWidth;
                const startX = (canvas.width - totalWidth) / 2;
                
                ctx.textAlign = 'left';
                ctx.fillText(text, startX, y);
                if (isLoaded && sprite) {
                    ctx.drawImage(sprite, startX + textWidth + 10, y - 14, iconSize, iconSize);
                }
            };

            if (currentLevel === 10) {
                if (!isLevelWon) {
                    renderLine(`Кситон уничтожил вас`, null, false, canvas.height / 2);
                }
            } else if (gameState === 'campaign' && (currentLevel === 1 || currentLevel === 2)) {
                renderLine(`Уничтожено обычных: ${destroyedBasicEnemies}`, enemySprite1, isEnemy1Loaded, canvas.height / 2 - 10);
            } else if (gameState === 'campaign' && (currentLevel === 3 || currentLevel === 4)) {
                renderLine(`Уничтожено обычных: ${destroyedBasicEnemies}`, enemySprite1, isEnemy1Loaded, canvas.height / 2 - 25);
                renderLine(`Уничтожено лёгких: ${destroyedLightEnemies}`, lightEnemySprite, isLightEnemyLoaded, canvas.height / 2 + 5);
            } else if (gameState === 'campaign' && (currentLevel === 5 || currentLevel === 6)) {
                renderLine(`Уничтожено обычных: ${destroyedBasicEnemies}`, enemySprite1, isEnemy1Loaded, canvas.height / 2 - 40);
                renderLine(`Уничтожено лёгких: ${destroyedLightEnemies}`, lightEnemySprite, isLightEnemyLoaded, canvas.height / 2 - 15);
                renderLine(`Уничтожено тяжёлых: ${destroyedHeavyEnemies}`, heavyEnemySprite1, isHeavyEnemy1Loaded, canvas.height / 2 + 10);
            } else if (gameState === 'campaign' && (currentLevel === 7 || currentLevel === 8)) {
                renderLine(`Уничтожено обычных: ${destroyedBasicEnemies}`, enemySprite1, isEnemy1Loaded, canvas.height / 2 - 40);
                renderLine(`Уничтожено лёгких: ${destroyedLightEnemies}`, lightEnemySprite, isLightEnemyLoaded, canvas.height / 2 - 15);
                renderLine(`Уничтожено тяжёлых: ${destroyedHeavyEnemies}`, heavyEnemySprite1, isHeavyEnemy1Loaded, canvas.height / 2 + 10);
                renderLine(`Уничтожено изумрудных: ${destroyedEmeraldEnemies}`, emeraldHeavyEnemySprite1, isEmeraldHeavy1Loaded, canvas.height / 2 + 35);
            } else {
                renderLine(`Уничтожено обычных: ${destroyedBasicEnemies}`, enemySprite1, isEnemy1Loaded, canvas.height / 2 - 60);
                renderLine(`Уничтожено лёгких: ${destroyedLightEnemies}`, lightEnemySprite, isLightEnemyLoaded, canvas.height / 2 - 35);
                renderLine(`Уничтожено тяжёлых: ${destroyedHeavyEnemies}`, heavyEnemySprite1, isHeavyEnemy1Loaded, canvas.height / 2 - 10);
                renderLine(`Уничтожено изумрудных: ${destroyedEmeraldEnemies}`, emeraldHeavyEnemySprite1, isEmeraldHeavy1Loaded, canvas.height / 2 + 15);
                renderLine(`Уничтожено рубиновых: ${destroyedRubyEnemies}`, rubySuperHeavySprite1, isRubySuperHeavy1Loaded, canvas.height / 2 + 40);
            }

            ctx.restore();
        }
    }

    ctx.restore();
}

function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

gameLoop();