// js/assets.js
// Precarga de imágenes PNG para que el juego corra fluido a 60 FPS sin parpadeos

export const images = {};

const ASSET_PATHS = {
  player: './assets/player.png',
  star: './assets/player2.png',
  floor1: './assets/floor1.png',
  rock_1:  './assets/rock_1.png',  
  spider_bot: './assets/spider_bot.png',
  robot_guard: './assets/robot_guard.png',
  drone_x: './assets/drone_x.png',
  acid: './assets/acid.png',
  boss_05: './assets/boss_05.png',
  boss_10: './assets/boss_10.png',
  boss_15: './assets/boss_15.png',
  boss_20: './assets/boss_20.png',
  boss_25: './assets/boss_25.png',
  boss_30: './assets/boss_30.png',
  boss_35: './assets/boss_35.png',
  boss_40: './assets/boss_40.png',
  boss_45: './assets/boss_45.png',
  boss_50: './assets/boss_50.png'
};

export function loadAssets() {
  const entries = Object.entries(ASSET_PATHS);

  return Promise.all(
    entries.map(([key, src]) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = src;

        img.onload = () => {
          images[key] = img;
          resolve();
        };

        // Si alguna imagen aún no existe en assets/, no bloquea ni rompe el juego
        img.onerror = () => {
          console.warn(`[assets] No se encontró ${src}, se usará el dibujo por defecto.`);
          images[key] = null;
          resolve();
        };
      });
    })
  );
}