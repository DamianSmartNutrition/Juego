import { ACID_DAMAGE, state } from './state.js';
import { screenToGrid, spawnLaser } from './grid.js';
import { hideRewardScreen, setLog, showRewardScreen, updateHUD } from './ui.js';

function getDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function isRuinsTile(x, y) {
  return state.ruins.some(tile => tile.x === x && tile.y === y);
}

function isAcidTile(x, y) {
  return state.acidPools.some(tile => tile.x === x && tile.y === y);
}

function isOccupiedByEnemy(x, y, ignoredEnemy = null) {
  return state.enemies.some(enemy => enemy !== ignoredEnemy && enemy.x === x && enemy.y === y);
}

function applyAcidDamage(unit, unitName) {
  if (!isAcidTile(unit.x, unit.y)) return;

  unit.hp = Math.max(0, unit.hp - ACID_DAMAGE);
  setLog(`${unitName.toUpperCase()} STEPPED INTO ACID -${ACID_DAMAGE} HP`);
}

export function selectSkill(skill) {
  if (!state.isPlayerTurn || state.gameWon) return;

  if (skill === 'repair') {
    if (state.player.ap < 1 || state.player.energy < 10) {
      setLog('INSUFFICIENT AP OR ENERGY!');
      return;
    }
    state.player.ap -= 1;
    state.player.energy -= 10;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 20);
    setLog('NANO-REPAIR ACTIVATED: +20 HP');
    updateHUD();
    return;
  }

  state.selectedSkill = skill;
}

export function handleCanvasMouseMove(x, y) {
  state.hoverTile = screenToGrid(x, y);
}

export function handleCanvasClick() {
  if (!state.isPlayerTurn || state.gameWon || !state.hoverTile) return;

  const { player } = state;
  const targetEnemy = state.enemies.find(enemy =>
    enemy.x === state.hoverTile.x && enemy.y === state.hoverTile.y
  );
  const dist = getDistance(player, state.hoverTile);

  if (state.selectedSkill === 'move') {
    if (targetEnemy || (state.hoverTile.x === player.x && state.hoverTile.y === player.y)) return;
    if (isRuinsTile(state.hoverTile.x, state.hoverTile.y)) {
      setLog('RUINS BLOCK THIS TILE!');
      return;
    }
    if (dist <= 2 && player.ap >= 1) {
      player.x = state.hoverTile.x;
      player.y = state.hoverTile.y;
      player.ap -= 1;

      if (isAcidTile(player.x, player.y)) {
        applyAcidDamage(player, 'Player');
      } else {
        setLog(`MOVED TO SECTOR [${player.x},${player.y}]`);
      }

      if (player.hp <= 0) {
        setLog('SYSTEM FAILURE - CYBORG TERMINATED');
      }
      updateHUD();
    } else {
      setLog('OUT OF RANGE OR NO AP!');
    }
  } else if (state.selectedSkill === 'plasma') {
    if (targetEnemy && dist <= 4 && player.ap >= 2) {
      player.ap -= 2;
      const dmg = Math.floor(Math.random() * 12) + 20 + state.plasmaDamageBonus;
      targetEnemy.hp -= dmg;
      spawnLaser(player, targetEnemy, '#39ff14');
      setLog(`PLASMA BURST! CRITICAL HIT: -${dmg} DMG`);
      cleanDeadEnemies();
      updateHUD();
    } else {
      setLog('SELECT A ROBOT IN RANGE (4 TILES)!');
    }
  } else if (state.selectedSkill === 'slash') {
    if (targetEnemy && dist === 1 && player.ap >= 2) {
      player.ap -= 2;
      const dmg = 35;
      targetEnemy.hp -= dmg;
      spawnLaser(player, targetEnemy, '#00e5ff');
      setLog(`CYBER-SLASH! SEVERED CIRCUITS: -${dmg} DMG`);
      cleanDeadEnemies();
      updateHUD();
    } else {
      setLog('MUST BE ADJACENT TO TARGET!');
    }
  }
}

export function cleanDeadEnemies() {
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  if (state.enemies.length === 0 && !state.gameWon) {
    state.gameWon = true;
    setLog('SECTOR 04 PURGED! VICTORY!');
    showRewardScreen();
  }
}

export function chooseImplant(implant) {
  if (!state.gameWon || state.rewardClaimed) return;

  const implantNames = {
    'reinforced-armor': 'BLINDAJE REACTIVO',
    'plasma-amplifier': 'AMPLIFICADOR DE PLASMA',
    'action-core': 'NÚCLEO DE ACCIÓN'
  };

  switch (implant) {
    case 'reinforced-armor':
      state.player.maxHp += 25;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
      break;
    case 'plasma-amplifier':
      state.plasmaDamageBonus += 8;
      break;
    case 'action-core':
      state.player.maxAp += 1;
      state.player.ap += 1;
      break;
    default:
      return;
  }

  state.rewardClaimed = true;
  hideRewardScreen();
  setLog(`IMPLANTE INSTALADO: ${implantNames[implant]}`);
  updateHUD();
}

export function endPlayerTurn() {
  if (!state.isPlayerTurn || state.gameWon) return;
  state.isPlayerTurn = false;
  setLog('ENEMY PHASE - ROBOTS CALCULATING...');

  setTimeout(() => {
    const enemyCount = state.enemies.length;
    state.enemies.forEach((enemy, index) => {
      setTimeout(() => {
        if (state.player.hp <= 0 || state.gameWon) return;

        const dist = getDistance(enemy, state.player);
        if (dist > 2) {
          let nextX = enemy.x;
          let nextY = enemy.y;

          if (enemy.x > state.player.x) nextX--;
          else if (enemy.x < state.player.x) nextX++;
          else if (enemy.y > state.player.y) nextY--;
          else if (enemy.y < state.player.y) nextY++;

          if (!isRuinsTile(nextX, nextY) &&
              !isOccupiedByEnemy(nextX, nextY, enemy) &&
              !(nextX === state.player.x && nextY === state.player.y)) {
            enemy.x = nextX;
            enemy.y = nextY;
            applyAcidDamage(enemy, enemy.name);
          }
        } else {
          const dmg = 10;
          state.player.hp = Math.max(0, state.player.hp - dmg);
          spawnLaser(enemy, state.player, '#ff2a2a');
          setLog(`${enemy.name.toUpperCase()} FIRED! -${dmg} HP`);
          updateHUD();
        }

        cleanDeadEnemies();
        updateHUD();
      }, index * 450);
    });

    setTimeout(() => {
      if (state.gameWon) return;
      state.turn++;
      state.player.ap = state.player.maxAp;
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 10);
      state.isPlayerTurn = true;
      updateHUD();

      if (state.player.hp <= 0) {
        setLog('SYSTEM FAILURE - CYBORG TERMINATED');
      } else {
        setLog(`TURN ${state.turn} - PLAYER PHASE`);
      }
    }, enemyCount * 450 + 500);
  }, 500);
}
