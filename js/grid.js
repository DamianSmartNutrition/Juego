import { state } from './state.js';

export const GRID_SIZE = 8;
export const TILE_W = 96;
export const TILE_H = 48;
const ORIGIN_X = 640;
const ORIGIN_Y = 170;

export function gridToScreen(gx, gy) {
  return {
    x: ORIGIN_X + (gx - gy) * (TILE_W / 2),
    y: ORIGIN_Y + (gx + gy) * (TILE_H / 2)
  };
}

export function screenToGrid(sx, sy) {
  const dx = sx - ORIGIN_X;
  const dy = sy - ORIGIN_Y;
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

function drawIsoTile(ctx, gx, gy, fillColor, strokeColor) {
  const pos = gridToScreen(gx, gy);
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y);
  ctx.lineTo(pos.x + TILE_W / 2, pos.y + TILE_H / 2);
  ctx.lineTo(pos.x, pos.y + TILE_H);
  ctx.lineTo(pos.x - TILE_W / 2, pos.y + TILE_H / 2);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawRuins(ctx, gx, gy) {
  const pos = gridToScreen(gx, gy);
  const cx = pos.x;
  const baseY = pos.y + TILE_H * 0.72;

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

function drawUnit(ctx, unit, isPlayer) {
  const pos = gridToScreen(unit.x, unit.y);
  const cx = pos.x;
  const cy = pos.y + TILE_H / 2;

  ctx.beginPath();
  ctx.ellipse(cx, cy, 22, 11, 0, 0, Math.PI * 2);
  ctx.strokeStyle = isPlayer ? '#39ff14' : '#ff3b3b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isPlayer ? '#d9ffe2' : '#3a423d';
  ctx.fillRect(cx - 10, cy - 36, 20, 32);

  ctx.fillStyle = '#39ff14';
  ctx.shadowColor = '#39ff14';
  ctx.shadowBlur = 10;
  ctx.fillRect(cx - 6, cy - 30, 12, 5);
  ctx.shadowBlur = 0;

  const hpPct = unit.hp / unit.maxHp;
  ctx.fillStyle = '#111';
  ctx.fillRect(cx - 16, cy - 46, 32, 4);
  ctx.fillStyle = isPlayer ? '#39ff14' : '#ff3b3b';
  ctx.fillRect(cx - 16, cy - 46, 32 * hpPct, 4);
}

export function renderScene(ctx) {
  ctx.clearRect(0, 0, 1280, 720);

  for (let x = 0; x < GRID_SIZE; x++) {
    for (let y = 0; y < GRID_SIZE; y++) {
      let fill = (x + y) % 2 === 0 ? '#141a16' : '#18201b';
      let stroke = '#243629';
      const dist = Math.abs(state.player.x - x) + Math.abs(state.player.y - y);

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

  state.acidPools.forEach(pool => drawAcid(ctx, pool.x, pool.y));
  state.ruins.forEach(tile => drawRuins(ctx, tile.x, tile.y));

  const allUnits = [
    { ...state.player, isPlayer: true },
    ...state.enemies.map(enemy => ({ ...enemy, isPlayer: false }))
  ].sort((a, b) => (a.x + a.y) - (b.x + b.y));

  allUnits.forEach(unit => drawUnit(ctx, unit, unit.isPlayer));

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
