import { state } from './state.js';

export function setLog(text) {
  document.getElementById('combat-log').textContent = text;
}

export function updateHUD() {
  const { player, enemies } = state;
  document.getElementById('hp-text').textContent = `${player.hp}/${player.maxHp}`;
  document.getElementById('hp-bar').style.width = `${(player.hp / player.maxHp) * 100}%`;
  document.getElementById('energy-text').textContent = `${player.energy}/${player.maxEnergy}`;
  document.getElementById('energy-bar').style.width = `${(player.energy / player.maxEnergy) * 100}%`;
  document.getElementById('ap-text').textContent = `${player.ap} / ${player.maxAp}`;
  document.getElementById('enemies-count').textContent = enemies.length;
}

export function showRewardScreen() {
  document.getElementById('reward-screen').hidden = false;
  document.querySelector('[data-implant="reinforced-armor"]').focus();
}

export function hideRewardScreen() {
  document.getElementById('reward-screen').hidden = true;
}

export function initializeUI({
  onCanvasMove,
  onCanvasClick,
  onSkillSelect,
  onEndTurn,
  onImplantSelect
}) {
  const canvas = document.getElementById('gameCanvas');

  canvas.addEventListener('mousemove', event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onCanvasMove(x, y);
  });
  canvas.addEventListener('click', onCanvasClick);

  document.querySelectorAll('.skill-btn').forEach(button => {
    button.addEventListener('click', () => {
      const skill = button.id.replace('skill-', '');
      onSkillSelect(skill);
      if (skill !== 'repair' && state.selectedSkill === skill) {
        document.querySelectorAll('.skill-btn').forEach(skillButton => {
          skillButton.classList.toggle('active', skillButton === button);
        });
      }
    });
  });

  document.getElementById('end-turn-btn').addEventListener('click', onEndTurn);
  document.querySelectorAll('.implant-card').forEach(button => {
    button.addEventListener('click', () => onImplantSelect(button.dataset.implant));
  });
}
