import { ACID_DAMAGE, createEnemyWave, selectSectorMap, state } from './state.js';
import { screenToGrid, spawnExplosion, spawnLaser, startPlayerMovement } from './grid.js';
import { hideRewardScreen, setLog, showRewardScreen, showSectorBanner, updateHUD } from './ui.js';
import { playPlasmaBurst, playWeaponSound } from './audio.js';

function getDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function faceTarget(attacker, target) {
  const attackerScreenX = attacker.x - attacker.y;
  const targetScreenX = target.x - target.y;
  attacker.facing = targetScreenX < attackerScreenX ? -1 : 1;
}

function getActivePlayer() {
  if (state.activeUnit === 'player2' && state.player2 && state.player2.hp > 0) {
    return state.player2;
  }
  return state.player;
}

function getLivingAllies() {
  const allies = [];
  if (state.player && state.player.hp > 0) allies.push(state.player);
  if (state.player2 && state.player2.hp > 0) allies.push(state.player2);
  return allies;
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

function isOccupiedByAlly(x, y) {
  return getLivingAllies().some(ally => ally.x === x && ally.y === y);
}

function applyAcidDamage(unit, unitName) {
  if (!isAcidTile(unit.x, unit.y)) return;

  unit.hp = Math.max(0, unit.hp - ACID_DAMAGE);
  setLog(`${unitName.toUpperCase()} STEPPED INTO ACID -${ACID_DAMAGE} HP`);
}

function launchSpiderWeb(enemy, target) {
  faceTarget(enemy, target);
  const sector = state.sector;
  const targetPosition = { x: target.x, y: target.y };
  const projectile = {
    from: { x: enemy.x, y: enemy.y },
    to: targetPosition,
    startedAt: Date.now(),
    duration: 460
  };
  state.webProjectiles.push(projectile);
  playWeaponSound('web');

  setTimeout(() => {
    state.webProjectiles = state.webProjectiles.filter(active => active !== projectile);
    if (state.sector !== sector || target.x !== targetPosition.x || target.y !== targetPosition.y) return;

    const expiresAt = Date.now() + 20000;
    target.webbedUntil = expiresAt;
    target.slimeUntil = expiresAt;
    setLog(`SPIDER WEB HIT ${target.name === 'Star' ? 'STAR' : 'PLAYER'}! PLASMA RANGE REDUCED // 20 SEC`);
  }, projectile.duration);
}

export function selectSkill(skill) {
  if (!state.isPlayerTurn || state.gameWon) return;

  const active = getActivePlayer();

  if (skill === 'repair') {
    if (active.ap < 1 || active.energy < 10) {
      setLog('INSUFFICIENT AP OR ENERGY!');
      return;
    }
    active.ap -= 1;
    active.energy -= 10;
    active.hp = Math.min(active.maxHp, active.hp + 20);
    setLog(`NANO-REPAIR ACTIVATED (${active.name || 'PLAYER'}): +20 HP`);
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

  const active = getActivePlayer();
  const unitName = active.name === 'Star' ? 'Star' : 'Player';
  const targetEnemy = state.enemies.find(enemy =>
    enemy.x === state.hoverTile.x && enemy.y === state.hoverTile.y
  );
  const dist = getDistance(active, state.hoverTile);

  if (state.selectedSkill === 'move') {
    if (targetEnemy || isOccupiedByAlly(state.hoverTile.x, state.hoverTile.y)) return;
    if (isRuinsTile(state.hoverTile.x, state.hoverTile.y)) {
      setLog('RUINS BLOCK THIS TILE!');
      return;
    }
    if (dist <= 2 && active.ap >= 1) {
      faceTarget(active, state.hoverTile);
      startPlayerMovement(active.x, active.y, state.hoverTile.x, state.hoverTile.y, state.activeUnit);
      active.x = state.hoverTile.x;
      active.y = state.hoverTile.y;
      active.ap -= 1;

      if (isAcidTile(active.x, active.y)) {
        applyAcidDamage(active, unitName);
      } else {
        setLog(`${unitName.toUpperCase()} MOVED TO SECTOR [${active.x},${active.y}]`);
      }

      if (active.hp <= 0) {
        setLog(`${unitName.toUpperCase()} DOWN!`);
      }
      updateHUD();
    } else {
      setLog('OUT OF RANGE OR NO AP!');
    }
  } else if (state.selectedSkill === 'plasma') {
    const range = Date.now() < active.webbedUntil ? 3 : 4;
    if (targetEnemy && dist <= range && active.ap >= 2) {
      faceTarget(active, targetEnemy);
      active.ap -= 2;
      const dmg = Math.floor(Math.random() * 12) + 20 + state.plasmaDamageBonus;
      targetEnemy.hp -= dmg;
      playPlasmaBurst();
      spawnLaser(active, targetEnemy, active.name === 'Star' ? '#ffb347' : '#39ff14');
      setLog(`${unitName.toUpperCase()} PLASMA BURST! CRITICAL HIT: -${dmg} DMG`);
      cleanDeadEnemies();
      updateHUD();
    } else {
      setLog(`SELECT A ROBOT IN RANGE (${range} TILES)!`);
    }
  } else if (state.selectedSkill === 'slash') {
    if (targetEnemy && dist === 1 && active.ap >= 2) {
      faceTarget(active, targetEnemy);
      active.ap -= 2;
      const dmg = 35;
      targetEnemy.hp -= dmg;
      playWeaponSound('slash');
      spawnLaser(active, targetEnemy, '#00e5ff');
      setLog(`${unitName.toUpperCase()} CYBER-SLASH! SEVERED CIRCUITS: -${dmg} DMG`);
      cleanDeadEnemies();
      updateHUD();
    } else {
      setLog('MUST BE ADJACENT TO TARGET!');
    }
  }
}

export function cleanDeadEnemies() {
  const defeated = state.enemies.filter(enemy => enemy.hp <= 0);
  defeated.forEach(enemy => {
    spawnExplosion(enemy.x, enemy.y);
    playWeaponSound('explosion');
  });
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  if (state.enemies.length === 0 && !state.gameWon) {
    state.gameWon = true;
    state.rewardClaimed = false;
    setLog(`SECTOR ${String(state.sector).padStart(2, '0')} PURGED! VICTORY!`);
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
      if (state.player2) {
        state.player2.maxHp += 25;
        state.player2.hp = Math.min(state.player2.maxHp, state.player2.hp + 25);
      }
      break;
    case 'plasma-amplifier':
      state.plasmaDamageBonus += 8;
      break;
    case 'action-core':
      state.player.maxAp += 1;
      state.player.ap += 1;
      if (state.player2) {
        state.player2.maxAp += 1;
        state.player2.ap += 1;
      }
      break;
    default:
      return;
  }

  state.rewardClaimed = true;
  state.sector += 1;
  selectSectorMap();
  state.enemies = createEnemyWave(state.sector, state.player, state);
  state.player.ap = state.player.maxAp;
  if (state.player2) state.player2.ap = state.player2.maxAp;
  state.activeUnit = 'player';
  state.isPlayerTurn = true;
  state.gameWon = false;
  hideRewardScreen();
  showSectorBanner(state.sector);
  const bossWarning = state.sector % 5 === 0 ? ' ¡ALERTA: JEFE DETECTADO!' : '';
  setLog(`${implantNames[implant]} INSTALADO // SECTOR ${String(state.sector).padStart(2, '0')}${bossWarning}`);
  updateHUD();
}

export function endPlayerTurn() {
  if (!state.isPlayerTurn || state.gameWon) return;

  // Si termina Vanguard y Star sigue viva, le toca a Star.
  if (state.activeUnit === 'player' && state.player2 && state.player2.hp > 0) {
    state.activeUnit = 'player2';
    state.selectedSkill = 'move';
    setLog(`TURN ${state.turn} - STAR PHASE`);
    updateHUD();
    return;
  }

  // Si termina Star (o no está viva), inicia la fase enemiga.
  state.isPlayerTurn = false;
  const enemyPhaseSector = state.sector;
  setLog('ENEMY PHASE - ROBOTS CALCULATING...');

  setTimeout(() => {
    if (state.sector !== enemyPhaseSector) return;
    const enemyCount = state.enemies.length;
    state.enemies.forEach((enemy, index) => {
      setTimeout(() => {
        const allies = getLivingAllies();
        if (allies.length === 0 || state.gameWon || state.sector !== enemyPhaseSector) return;

        // Elegir al aliado vivo más cercano (Vanguard o Star).
        const target = allies.reduce((closest, ally) =>
          getDistance(enemy, ally) < getDistance(enemy, closest) ? ally : closest
        , allies[0]);

        const dist = getDistance(enemy, target);
        if (enemy.name === 'Spider-Bot' && dist <= 4) {
          launchSpiderWeb(enemy, target);
        } else if (dist > 2) {
          let nextX = enemy.x;
          let nextY = enemy.y;

          if (enemy.x > target.x) nextX--;
          else if (enemy.x < target.x) nextX++;
          else if (enemy.y > target.y) nextY--;
          else if (enemy.y < target.y) nextY++;

          if (!isRuinsTile(nextX, nextY) &&
              !isOccupiedByEnemy(nextX, nextY, enemy) &&
              !isOccupiedByAlly(nextX, nextY)) {
            faceTarget(enemy, { x: nextX, y: nextY });
            enemy.x = nextX;
            enemy.y = nextY;
            applyAcidDamage(enemy, enemy.name);
          }
        } else {
          faceTarget(enemy, target);
          const dmg = enemy.damage;
          target.hp = Math.max(0, target.hp - dmg);
          const isDrone = enemy.name === 'Drone-X';
          spawnLaser(enemy, target, isDrone ? '#008cff' : '#ff2a2a');
          playWeaponSound(isDrone ? 'drone' : 'guard');
          setLog(`${enemy.name.toUpperCase()} FIRED AT ${target.name === 'Star' ? 'STAR' : 'PLAYER'}! -${dmg} HP`);
          updateHUD();
        }

        cleanDeadEnemies();
        updateHUD();
      }, index * 450);
    });

    setTimeout(() => {
      if (state.gameWon || state.sector !== enemyPhaseSector) return;
      state.turn++;
      state.player.ap = state.player.maxAp;
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 10);
      if (state.player2 && state.player2.hp > 0) {
        state.player2.ap = state.player2.maxAp;
        state.player2.energy = Math.min(state.player2.maxEnergy, state.player2.energy + 10);
      }
      state.activeUnit = state.player.hp > 0 ? 'player' : 'player2';
      state.selectedSkill = 'move';
      state.isPlayerTurn = true;
      updateHUD();

      if (getLivingAllies().length === 0) {
        setLog('SYSTEM FAILURE - SQUAD TERMINATED');
      } else {
        setLog(`TURN ${state.turn} - ${state.activeUnit === 'player2' ? 'STAR' : 'PLAYER'} PHASE`);
      }
    }, enemyCount * 450 + 500);
  }, 500);
}