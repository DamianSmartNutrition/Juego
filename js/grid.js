import { state } from './state.js';
import { images } from './assets.js';

export const GRID_SIZE = 8;
export const TILE_W = 96;
export const TILE_H = 48;
const ORIGIN_X = 640;
const ORIGIN_Y = 170;
const BIOMES = [
  {
    accent: '#39ff14',
    skyTop: '#07110c',
    skyBottom: '#14231a',
    farMountains: '#14251b',
    nearMountains: '#0b1711',
    fog: 'rgba(57, 255, 20, 0.1)'
  },
  {
    accent: '#ff2a55',
    skyTop: '#16090d',
    skyBottom: '#2a1118',
    farMountains: '#38151d',
    nearMountains: '#1b0c11',
    fog: 'rgba(255, 42, 85, 0.11)'
  },
  {
    accent: '#00e5ff',
    skyTop: '#061018',
    skyBottom: '#10232c',
    farMountains: '#17313a',
    nearMountains: '#0a171e',
    fog: 'rgba(0, 229, 255, 0.1)'
  }
];
const UNIT_IMAGE_KEYS = {
  'Spider-Bot': 'spider_bot',
  'Mech-Guard': 'robot_guard',
  'Drone-X': 'drone_x',
  Star: 'star',
  'OVERLORD S5': 'boss_05',
  'ARACHNO-QUEEN': 'boss_10',
  'CRYOCORE': 'boss_15',
  'VULCAN-PRIME': 'boss_20',
  'SPECTRE-ZERO': 'boss_25',
  'IRON-BASTION': 'boss_30',
  'TESLA-SENTINEL': 'boss_35',
  'VENOM-HYDRA': 'boss_40',
  'SOLAR-WARDEN': 'boss_45',
  'OMEGA-DREAD': 'boss_50'
};

function drawMountainLayer(ctx, width, height, baseY, peakHeight, color, seed) {
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, baseY);
  for (let x = 72; x < width; x += 72) {
    const peaks = Math.sin(x * 0.013 + seed) * 0.5 + 0.5;
    const ridges = Math.sin(x * 0.031 + seed * 2) * 0.5 + 0.5;
    ctx.lineTo(x, baseY - peaks * peakHeight - ridges * peakHeight * 0.24);
  }
  const endPeaks = Math.sin(width * 0.013 + seed) * 0.5 + 0.5;
  const endRidges = Math.sin(width * 0.031 + seed * 2) * 0.5 + 0.5;
  ctx.lineTo(width, baseY - endPeaks * peakHeight - endRidges * peakHeight * 0.24);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawBackground(ctx, width, height, sector) {
  const biomeIndex = Math.floor((sector - 1) / 5) % 3;
  const biome = BIOMES[biomeIndex];

  ctx.save();
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, biome.skyTop);
  sky.addColorStop(1, biome.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  drawMountainLayer(ctx, width, height, height * 0.7, height * 0.16, biome.farMountains, biomeIndex + 1);
  drawMountainLayer(ctx, width, height, height * 0.86, height * 0.2, biome.nearMountains, biomeIndex + 4);

  const fog = ctx.createLinearGradient(0, height * 0.58, 0, height);
  fog.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fog.addColorStop(1, biome.fog);
  ctx.fillStyle = fog;
  ctx.fillRect(0, height * 0.58, width, height * 0.42);

  const time = performance.now() * 0.001;
  for (let index = 0; index < 30; index++) {
    const seedX = (index * 173 + 41) % width;
    const seedY = (index * 97 + 53) % height;
    const x = seedX + Math.sin(time * 0.45 + index) * 9;
    const y = ((seedY - time * (4 + index % 4)) % height + height) % height;
    ctx.globalAlpha = 0.18 + (index % 4) * 0.09;
    ctx.fillStyle = biome.accent;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (index % 3) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlatformSides(ctx) {
  const cameraX = state.camera.x;
  const cameraY = state.camera.y;
  const right = {
    x: ORIGIN_X + GRID_SIZE * TILE_W / 2 + cameraX,
    y: ORIGIN_Y + GRID_SIZE * TILE_H / 2 + cameraY
  };
  const bottom = { x: ORIGIN_X + cameraX, y: ORIGIN_Y + GRID_SIZE * TILE_H + cameraY };
  const left = {
    x: ORIGIN_X - GRID_SIZE * TILE_W / 2 + cameraX,
    y: ORIGIN_Y + GRID_SIZE * TILE_H / 2 + cameraY
  };
  const depth = 20;

  ctx.fillStyle = '#070b0d';
  ctx.strokeStyle = '#202c30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(bottom.x, bottom.y + depth);
  ctx.lineTo(left.x, left.y + depth);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0c1215';
  ctx.beginPath();
  ctx.moveTo(bottom.x, bottom.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(right.x, right.y + depth);
  ctx.lineTo(bottom.x, bottom.y + depth);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function gridToScreen(gx, gy) {
  return {
    x: ORIGIN_X + (gx - gy) * (TILE_W / 2) + state.camera.x,
    y: ORIGIN_Y + (gx + gy) * (TILE_H / 2) + state.camera.y
  };
}

export function screenToGrid(sx, sy) {
  const dx = sx - state.camera.x - ORIGIN_X;
  const dy = sy - state.camera.y - ORIGIN_Y;
  const gx = Math.floor((dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2);
  const gy = Math.floor((dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2);

  if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
    return { x: gx, y: gy };
  }
  return null;
}

export function spawnLaser(from, to, color) {
  const start = gridToScreen(from.x, from.y);
  const end = gridToScreen(to.x, to.y);
  state.lasers.push({
    x1: start.x,
    y1: start.y - 18,
    x2: end.x,
    y2: end.y - 18,
    color,
    alpha: 1
  });
}

export function spawnExplosion(x, y) {
  state.explosions.push({ x, y, startedAt: Date.now(), duration: 460 });
}

export function startPlayerMovement(fromX, fromY, toX, toY, unitKey = state.activeUnit) {
  const target = unitKey === 'player2' ? state.player2 : state.player;
  target.movementAnimation = {
    fromX,
    fromY,
    toX,
    toY,
    startedAt: Date.now(),
    duration: 260
  };
}

function drawIsoTile(ctx, gx, gy, fillColor, strokeColor) {
  const pos = gridToScreen(gx, gy);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  ctx.lineTo(pos.x + TILE_W / 2, pos.y + TILE_H / 2);
  ctx.lineTo(pos.x, pos.y + TILE_H);
  ctx.lineTo(pos.x - TILE_W / 2, pos.y + TILE_H / 2);
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function drawTileTexture(ctx, image, gx, gy) {
  const pos = gridToScreen(gx, gy);
  const drawW = TILE_W * 1.15;
  const drawH = drawW * (image.height / image.width);
  const centerY = pos.y + TILE_H / 2;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, pos.x - drawW / 2, centerY - drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawRuins(ctx, gx, gy) {
  const pos = gridToScreen(gx, gy);
  const cx = pos.x;
  const baseY = pos.y + TILE_H * 0.72;

  if (images.rock_1) {
    const scale = Math.min(
      (TILE_W * 0.75) / images.rock_1.width,
      (TILE_H * 1.5) / images.rock_1.height
    );
    const width = images.rock_1.width * scale;
    const height = images.rock_1.height * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(images.rock_1, cx - width / 2, baseY - height, width, height);
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#59645b';
  ctx.strokeStyle = '#95a38f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 25, baseY);
  ctx.lineTo(cx - 22, baseY - 34);
  ctx.lineTo(cx - 5, baseY - 48);
  ctx.lineTo(cx + 18, baseY - 29);
  ctx.lineTo(cx + 25, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#252b27';
  ctx.fillRect(cx - 8, baseY - 24, 14, 24);
}

function drawAcid(ctx, gx, gy) {
  const pos = gridToScreen(gx, gy);
  const cx = pos.x;
  const cy = pos.y + TILE_H * 0.62;

  if (images.acid) {
    drawTileTexture(ctx, images.acid, gx, gy);
    return;
  }

  ctx.beginPath();
  ctx.ellipse(cx, cy, 34, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(132, 255, 31, 0.72)';
  ctx.fill();
  ctx.strokeStyle = '#baff55';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#dfff64';
  ctx.beginPath();
  ctx.arc(cx - 12, cy - 2, 3, 0, Math.PI * 2);
  ctx.arc(cx + 10, cy + 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawWebProjectiles(ctx) {
  const now = Date.now();
  state.webProjectiles = state.webProjectiles.filter(projectile =>
    now - projectile.startedAt <= projectile.duration
  );

  state.webProjectiles.forEach(projectile => {
    const progress = Math.min(1, (now - projectile.startedAt) / projectile.duration);
    const start = gridToScreen(projectile.from.x, projectile.from.y);
    const end = gridToScreen(projectile.to.x, projectile.to.y);
    const x = start.x + (end.x - start.x) * progress;
    const y = start.y + TILE_H / 2 + (end.y + TILE_H / 2 - start.y - TILE_H / 2) * progress;

    ctx.save();
    ctx.strokeStyle = '#bd55ff';
    ctx.fillStyle = 'rgba(177, 64, 255, 0.3)';
    ctx.shadowColor = '#bd55ff';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y + TILE_H / 2);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 6);
    ctx.lineTo(x + 8, y + 6);
    ctx.moveTo(x + 8, y - 6);
    ctx.lineTo(x - 8, y + 6);
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y + 10);
    ctx.stroke();
    ctx.restore();
  });
}

function drawExplosions(ctx) {
  const now = Date.now();
  state.explosions = state.explosions.filter(explosion =>
    now - explosion.startedAt < explosion.duration
  );

  state.explosions.forEach(explosion => {
    const progress = (now - explosion.startedAt) / explosion.duration;
    const pos = gridToScreen(explosion.x, explosion.y);
    const cx = pos.x;
    const cy = pos.y + TILE_H / 2;
    const radius = 4 + progress * 18;

    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#ffb347';
    ctx.fillStyle = '#ff5a36';
    ctx.shadowColor = '#ff7838';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let ray = 0; ray < 6; ray++) {
      const angle = ray * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * radius * 0.55, cy + Math.sin(angle) * radius * 0.55);
      ctx.lineTo(cx + Math.cos(angle) * (radius + 7), cy + Math.sin(angle) * (radius + 7));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, 4 * (1 - progress)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawUnit(ctx, unit, isPlayer) {
  let drawX = unit.x;
  let drawY = unit.y;
  if (unit.movementAnimation) {
    const movement = unit.movementAnimation;
    const progress = Math.min(1, (Date.now() - movement.startedAt) / movement.duration);
    const eased = progress * progress * (3 - 2 * progress);
    drawX = movement.fromX + (movement.toX - movement.fromX) * eased;
    drawY = movement.fromY + (movement.toY - movement.fromY) * eased;
    if (progress >= 1) unit.movementAnimation = null;
  }

  const pos = gridToScreen(drawX, drawY);
  const entranceProgress = isPlayer || !unit.spawnedAt
    ? 1
    : Math.min(1, (Date.now() - unit.spawnedAt) / 1100);
  pos.y -= (1 - entranceProgress) * 110;
  const cx = pos.x;
  const floatOffset = unit.name === 'Drone-X'
    ? Math.sin(performance.now() * 0.004) * 3
    : 0;
  const cy = pos.y + TILE_H / 2 - floatOffset;
  const image = isPlayer
    ? (unit.name === 'Star' ? (images.star || images.player2) : images.player)
    : images[UNIT_IMAGE_KEYS[unit.name]];
  const playerSpriteHeight = 64;
  const isFocused = state.activeUnit === 'player2'
    ? unit.name === 'Star'
    : isPlayer && unit.name !== 'Star';

  ctx.save();
  ctx.globalAlpha = entranceProgress < 0.15 ? 0.35 + entranceProgress * 4 : 1;

  // Anillo de equipo bajo los aliados.
  if (isPlayer) {
    ctx.save();
    ctx.strokeStyle = unit.name === 'Star'
      ? 'rgba(255, 120, 0, 0.45)'
      : 'rgba(0, 229, 255, 0.45)';
    ctx.fillStyle = unit.name === 'Star'
      ? 'rgba(255, 120, 0, 0.12)'
      : 'rgba(57, 255, 20, 0.12)';
    ctx.lineWidth = isFocused ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, isFocused ? 27 : 23, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isFocused) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TURNO ACTIVO', cx, cy - 54);
    }
    ctx.restore();
  }

  if (image && image.complete && image.naturalWidth > 0) {
    const spriteHeight = isPlayer ? playerSpriteHeight : (unit.isBoss ? 65 : 48);
    const spriteWidth = image.width * (spriteHeight / image.height);

    // Animación de respiración, balanceo y giro (facing: 1 = derecha, -1 = izquierda).
    const t = performance.now() * 0.004 + (unit.id || 0) * 1.7 + (unit.name === 'Star' ? 2.1 : 0);
    const breath = Math.sin(t) * 0.035;
    const swayX = Math.cos(t * 0.5) * 1.5;
    const scaleX = 1 - breath * 0.4;
    const scaleY = 1 + breath;
    const facing = unit.facing || 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!isPlayer && unit.isBoss) {
      ctx.shadowColor = 'rgba(255, 50, 50, 0.9)';
      ctx.shadowBlur = 16;
    }

    ctx.translate(cx + swayX, cy);
    ctx.scale(facing * scaleX, scaleY);

    ctx.drawImage(
      image,
      -spriteWidth / 2,
      -spriteHeight,
      spriteWidth,
      spriteHeight
    );
    ctx.restore();
  } else {
    // Respaldo solo si la imagen no cargó.
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22, 11, 0, 0, Math.PI * 2);
    ctx.strokeStyle = isPlayer ? '#39ff14' : '#ff3b3b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isPlayer ? '#d9ffe2' : '#3a423d';
    ctx.fillRect(cx - 10, cy - 36, 20, 32);
  }

  if (unit.name === 'Star') {
    ctx.save();
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAR', cx, cy + 15);
    ctx.restore();
  }

  if (isPlayer && unit.slimeUntil > Date.now()) {
    const remaining = unit.slimeUntil - Date.now();
    ctx.save();
    ctx.globalAlpha = Math.min(0.9, remaining / 2500);
    ctx.fillStyle = '#bd55ff';
    [[-9, -31, 3], [4, -26, 2.5], [-2, -15, 2], [10, -20, 2.5], [-12, -9, 2]].forEach(([dx, dy, size]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  const hpPct = unit.hp / unit.maxHp;
  const hpBarY = isPlayer ? cy - playerSpriteHeight + 2 : (unit.isBoss ? cy - 68 : cy - 46);
  ctx.fillStyle = '#111';
  ctx.fillRect(cx - 16, hpBarY, 32, 4);
  ctx.fillStyle = isPlayer ? '#39ff14' : '#ff3b3b';
  ctx.fillRect(cx - 16, hpBarY, 32 * hpPct, 4);
  ctx.restore();
}

export function renderScene(ctx) {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  drawBackground(ctx, width, height, state.sector);

  const active = state.activeUnit === 'player2' ? state.player2 : state.player;
  const playerScreenX = ORIGIN_X + (active.x - active.y) * (TILE_W / 2);
  const playerScreenY = ORIGIN_Y + (active.x + active.y) * (TILE_H / 2) + TILE_H / 2;
  const targetCameraX = Math.max(-176, Math.min(176, width / 2 - playerScreenX));
  const targetCameraY = Math.max(-100, Math.min(100, height / 2 - playerScreenY));
  state.camera.x += (targetCameraX - state.camera.x) * 0.06;
  state.camera.y += (targetCameraY - state.camera.y) * 0.06;
  drawPlatformSides(ctx);

  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      if (images.floor1) {
        drawTileTexture(ctx, images.floor1, x, y);
      } else {
        const fill = (x + y) % 2 === 0 ? '#141a16' : '#18201b';
        drawIsoTile(ctx, x, y, fill, null);
      }
    }
  }

  state.acidPools.forEach(pool => drawAcid(ctx, pool.x, pool.y));

  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      let fill = null;
      let stroke = '#243629';
      const dist = Math.abs(active.x - x) + Math.abs(active.y - y);

      if (state.isPlayerTurn && state.selectedSkill === 'move' && dist <= 2 && dist > 0 &&
          !state.ruins.some(tile => tile.x === x && tile.y === y)) {
        fill = 'rgba(57, 255, 20, 0.12)';
        stroke = '#39ff14';
      }
      if (state.hoverTile && state.hoverTile.x === x && state.hoverTile.y === y) {
        const blocked = state.ruins.some(tile => tile.x === x && tile.y === y);
        fill = blocked ? 'rgba(255, 59, 59, 0.28)' : 'rgba(57, 255, 20, 0.3)';
        stroke = blocked ? '#ff3b3b' : '#39ff14';
      }

      drawIsoTile(ctx, x, y, fill, stroke);
    }
  }

  state.ruins.forEach(tile => drawRuins(ctx, tile.x, tile.y));

  const allUnits = [
    { unit: state.player, isPlayer: true },
    ...(state.player2 ? [{ unit: state.player2, isPlayer: true }] : []),
    ...state.enemies.map(enemy => ({ unit: enemy, isPlayer: false }))
  ].sort((a, b) => (a.unit.x + a.unit.y) - (b.unit.x + b.unit.y));

  allUnits.forEach(({ unit, isPlayer }) => drawUnit(ctx, unit, isPlayer));
  drawWebProjectiles(ctx);
  drawExplosions(ctx);

  state.lasers.forEach((laser, i) => {
    ctx.beginPath();
    ctx.moveTo(laser.x1, laser.y1);
    ctx.lineTo(laser.x2, laser.y2);
    ctx.strokeStyle = laser.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = laser.color;
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;
    laser.alpha -= 0.04;
    if (laser.alpha <= 0) state.lasers.splice(i, 1);
  });
}