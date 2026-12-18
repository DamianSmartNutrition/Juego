import { getRandomMap } from './maps.js';

export const ACID_DAMAGE = 10;

const enemyTemplates = [
  { id: 1, name: 'Spider-Bot', x: 5, y: 2, maxHp: 40 },
  { id: 2, name: 'Mech-Guard', x: 6, y: 4, maxHp: 65 },
  { id: 3, name: 'Drone-X', x: 5, y: 6, maxHp: 35 }
];

export function createEnemyWave(sector, player, terrain) {
  const sectorOffset = Math.max(0, sector - 4);
  const hpMultiplier = 1 + sectorOffset * 0.2;
  const damage = 10 + sectorOffset * 2;
  const occupied = [];
  const star = terrain.player2;

  return enemyTemplates.map(template => {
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
    );
    const maxHp = Math.ceil(template.maxHp * hpMultiplier);
    occupied.push(position);

    return {
      ...template,
      ...position,
      hp: maxHp,
      maxHp,
      damage,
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