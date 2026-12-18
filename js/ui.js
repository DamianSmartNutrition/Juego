import { state } from './state.js';

export function setLog(text) {
  document.getElementById('combat-log').textContent = text;
}

export function showSectorBanner(sector) {
  const banner = document.getElementById('sector-banner');
  banner.textContent = `SECTOR ${sector}`;
  banner.classList.remove('visible');
  void banner.offsetWidth;
  banner.classList.add('visible');
  window.setTimeout(() => banner.classList.remove('visible'), 2600);
}

export function updateHUD() {
  const { enemies } = state;
  const active = state.activeUnit === 'player2' && state.player2
    ? state.player2
    : state.player;
  console.log('HUD:', state.activeUnit, active.ap, '/', active.maxAp); // <-- Aquí (línea 22)

  document.getElementById('hp-text').textContent = `${active.hp}/${active.maxHp}`;


  document.getElementById('hp-text').textContent = `${active.hp}/${active.maxHp}`;
  document.getElementById('hp-bar').style.width = `${(active.hp / active.maxHp) * 100}%`;
  document.getElementById('energy-text').textContent = `${active.energy}/${active.maxEnergy}`;
  document.getElementById('energy-bar').style.width = `${(active.energy / active.maxEnergy) * 100}%`;
  document.getElementById('ap-text').textContent = `${active.ap} / ${active.maxAp}`;
  document.getElementById('enemies-count').textContent = enemies.length;
  document.getElementById('sector-text').textContent = `SECTOR ${String(state.sector).padStart(2, '0')}`;
  document.getElementById('reward-sector-text').textContent = `SECTOR ${String(state.sector).padStart(2, '0')}`;
}

export function showRewardScreen() {
  document.getElementById('reward-sector-text').textContent = `SECTOR ${String(state.sector).padStart(2, '0')}`;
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