import { renderScene } from './grid.js';
import {
  chooseImplant,
  endPlayerTurn,
  handleCanvasClick,
  handleCanvasMouseMove,
  selectSkill
} from './combat.js';
import { initializeUI, updateHUD } from './ui.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

initializeUI({
  onCanvasMove: handleCanvasMouseMove,
  onCanvasClick: handleCanvasClick,
  onSkillSelect: selectSkill,
  onEndTurn: endPlayerTurn,
  onImplantSelect: chooseImplant
});

updateHUD();

function gameLoop() {
  renderScene(ctx);
  requestAnimationFrame(gameLoop);
}

gameLoop();
