import { getRandomMap } from './maps.js';

export const ACID_DAMAGE = 10;

const enemyTemplates = [
  { id: 1, name: 'Spider-Bot', x: 5, y: 2, maxHp: 40 },
  { id: 2, name: 'Mech-Guard', x: 6, y: 4, maxHp: 65 },
  { id: 3, name: 'Drone-X', x: 5, y: 6, maxHp: 35 }
];

const BOSS_CATALOG = [
  { sector: 5,  name: 'OVERLORD S5',     sprite: 'boss_05.png', maxHp: 140, damageBonus: 8 },
  { sector: 10, name: 'ARACHNO-QUEEN',   sprite: 'boss_10.png', maxHp: 170, damageBonus: 10 },
  { sector: 15, name: 'CRYOCORE',        sprite: 'boss_15.png', maxHp: 200, damageBonus: 12 },
  { sector: 20, name: 'VULCAN-PRIME',    sprite: 'boss_20.png', maxHp: 230, damageBonus: 14 },
  { sector: 25, name: 'SPECTRE-ZERO',    sprite: 'boss_25.png', maxHp: 260, damageBonus: 16 },
  { sector: 30, name: 'IRON-BASTION',    sprite: 'boss_30.png', maxHp: 300, damageBonus: 18 },
  { sector: 35, name: 'TESLA-SENTINEL',  sprite: 'boss_35.png', maxHp: 330, damageBonus: 20 },
  { sector: 40, name: 'VENOM-HYDRA',     sprite: 'boss_40.png', maxHp: 360, damageBonus: 22 },
  { sector: 45, name: 'SOLAR-WARDEN',    sprite: 'boss_45.png', maxHp: 400, damageBonus: 24 },
  { sector: 50, name: 'OMEGA-DREAD',     sprite: 'boss_50.png', maxHp: 450, damageBonus: 26 }
];

export function createEnemyWave(sector, player, terrain) {
  const sectorOffset = Math.max(0, sector - 4);
  const hpMultiplier = 1 + sectorOffset * 0.25;
  const damage = 10 + sectorOffset * 3;
  const isBossSector = sector % 5 === 0;
  const occupied = [];
  const star = terrain.player2;

  // Empieza en 3 y suma 1 enemigo por sector (máximo 8 para no saturar el 8x8)
  const totalEnemies = Math.min(8, 3 + sectorOffset);
  const waveTemplates = [];

  for (let i = 0; i < totalEnemies; i++) {
    const base = enemyTemplates[i % enemyTemplates.length];
    waveTemplates.push({
      ...base,
      id: i + 1,
      isBoss: false
    });
  }

  // Cada 5 sectores (5, 10, 15...) agregamos el Jefe correspondiente
  if (isBossSector) {
    const bossIndex = Math.floor(sector / 5) - 1;
    const bossData = BOSS_CATALOG[bossIndex % BOSS_CATALOG.length];

    waveTemplates.push({
      id: 99,
      name: bossData.name,
      sprite: bossData.sprite,
      x: 6,
      y: 4,
      maxHp: bossData.maxHp,
      damageBonus: bossData.damageBonus,
      isBoss: true
    });
  }

  return waveTemplates.map(template => {
    const candidates = [
      { x: template.x, y: template.y },
      ...Array.from({ length: 64 }, (_, index) => ({
        x: Math.floor(index / 8),
        y: index % 8
      }))
    ];

    const position = candidates.find(tile =>
      Math.abs(tile.x - player.x) + Math.abs(tile.y - player.y) >= 3 &&
      !(star && Math.abs(tile.x - star.x) + Math.abs(tile.y - star.y) < 2) &&
      !occupied.some(other => other.x === tile.x && other.y === tile.y) &&
      !terrain.ruins.some(obstacle => obstacle.x === tile.x && obstacle.y === tile.y) &&
      !terrain.acidPools.some(pool => pool.x === tile.x && pool.y === tile.y)
    ) || { x: 7, y: 7 };

    const maxHp = Math.ceil(template.maxHp * hpMultiplier);
    const enemyDamage = damage + (template.damageBonus || 0);
    occupied.push(position);

    return {
      ...template,
      ...position,
      hp: maxHp,
      maxHp,
      damage: enemyDamage,
      spawnedAt: Date.now()
    };
  });
}

export const state = {
  sector: 4,
  turn: 1,
  isPlayerTurn: true,
  activeUnit: 'player',
  selectedSkill: 'move',
  hoverTile: null,
  lasers: [],
  gameWon: false,
  rewardClaimed: false,
  plasmaDamageBonus: 0,
  mapIndex: -1,
  player: {
    x: 2,
    y: 4,
    hp: 82,
    maxHp: 100,
    energy: 45,
    maxEnergy: 60,
    ap: 4,
    maxAp: 4,
    webbedUntil: 0,
    slimeUntil: 0,
    movementAnimation: null
  },
  player2: {
    name: 'Star',
    x: 3,
    y: 4,
    hp: 110,
    maxHp: 110,
    energy: 50,
    maxEnergy: 50,
    ap: 4,
    maxAp: 4,
    webbedUntil: 0,
    slimeUntil: 0,
    movementAnimation: null
  },
  enemies: [],
  ruins: [],
  acidPools: [],
  webProjectiles: [],
  explosions: [],
  camera: { x: 0, y: 0 }
};

export function selectSectorMap() {
  const map = getRandomMap(state.mapIndex, state.player);
  state.mapIndex = map.mapIndex;
  state.ruins = map.ruins;
  state.acidPools = map.acidPools;
  state.player.x = map.playerPosition.x;
  state.player.y = map.playerPosition.y;

  // Ubicar a Star en una casilla libre al lado de Vanguard
  if (state.player2) {
    const offsets = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
      { dx: 1, dy: 1 },
      { dx: -1, dy: -1 }
    ];

    const freeTile = offsets
      .map(({ dx, dy }) => ({ x: state.player.x + dx, y: state.player.y + dy }))
      .find(pos =>
        pos.x >= 0 && pos.x < 8 &&
        pos.y >= 0 && pos.y < 8 &&
        !state.ruins.some(r => r.x === pos.x && r.y === pos.y) &&
        !state.acidPools.some(a => a.x === pos.x && a.y === pos.y)
      );

    if (freeTile) {
      state.player2.x = freeTile.x;
      state.player2.y = freeTile.y;
    }
  }
}

selectSectorMap();
state.enemies = createEnemyWave(state.sector, state.player, state);