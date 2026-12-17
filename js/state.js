export const ACID_DAMAGE = 10;

export const state = {
  turn: 1,
  isPlayerTurn: true,
  selectedSkill: 'move',
  hoverTile: null,
  lasers: [],
  gameWon: false,
  rewardClaimed: false,
  plasmaDamageBonus: 0,
  player: {
    x: 2,
    y: 4,
    hp: 82,
    maxHp: 100,
    energy: 45,
    maxEnergy: 60,
    ap: 4,
    maxAp: 4
  },
  enemies: [
    { id: 1, name: 'Spider-Bot', x: 5, y: 2, hp: 40, maxHp: 40 },
    { id: 2, name: 'Mech-Guard', x: 6, y: 4, hp: 65, maxHp: 65 },
    { id: 3, name: 'Drone-X', x: 5, y: 6, hp: 35, maxHp: 35 }
  ],
  ruins: [
    { x: 3, y: 1 },
    { x: 4, y: 3 },
    { x: 2, y: 6 },
    { x: 6, y: 6 },
    { x: 1, y: 3 }
  ],
  acidPools: [
    { x: 3, y: 3 },
    { x: 4, y: 5 },
    { x: 1, y: 5 },
    { x: 6, y: 2 }
  ]
};
