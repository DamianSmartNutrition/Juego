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
  acid: './assets/acid.png'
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