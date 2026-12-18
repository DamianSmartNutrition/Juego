import { renderScene } from './grid.js';
import { loadAssets } from './assets.js';
import {
  chooseImplant,
  endPlayerTurn,
  handleCanvasClick,
  handleCanvasMouseMove,
  selectSkill
} from './combat.js';
import { initializeUI, showSectorBanner, updateHUD } from './ui.js';
import { setMusicSector, setMusicVolume, startMusic } from './audio.js';
import { state } from './state.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

initializeUI({
  onCanvasMove: handleCanvasMouseMove,
  onCanvasClick: handleCanvasClick,
  onSkillSelect: selectSkill,
  onEndTurn: endPlayerTurn,
  onImplantSelect: chooseImplant
});

const volumeControl = document.getElementById('music-volume');
const volumeValue = document.getElementById('music-volume-value');
setMusicVolume(Number(volumeControl.value) / 100);
volumeControl.addEventListener('input', () => {
  const volume = Number(volumeControl.value);
  setMusicVolume(volume / 100);
  volumeValue.value = `${volume}%`;
  volumeValue.textContent = `${volume}%`;
  startMusic(state.sector);
});

document.addEventListener('pointerdown', () => startMusic(state.sector));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) startMusic(state.sector);
});

updateHUD();

let musicSector = state.sector;
function gameLoop() {
  if (state.sector !== musicSector) {
    musicSector = state.sector;
    setMusicSector(musicSector);
  }
  renderScene(ctx);
  requestAnimationFrame(gameLoop);
}

loadAssets().then(() => {
  state.enemies.forEach(enemy => {
    enemy.spawnedAt = Date.now();
  });
  showSectorBanner(state.sector);
  gameLoop();
});
