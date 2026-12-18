const SCALE = [0, 3, 5, 7, 10,12, 15, 17, 19, 22, 24, 27];
const PATTERN = [0, 2, 4, 1, 3, 2, 1, 4, 0, 3, 2, 4, 1, 3, 0, 2];
const ROOTS = [55, 48, 53];

let audioContext = null;
let masterGain = null;
let musicBus = null;
let scheduler = null;
let currentSector = 1;
let step = 0;
let volume = 0.4;

function midiToFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function createAudioGraph() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;

  audioContext = new AudioContextClass();
  masterGain = audioContext.createGain();
  musicBus = audioContext.createGain();
  const delay = audioContext.createDelay(1);
  const feedback = audioContext.createGain();
  const echoLevel = audioContext.createGain();

  masterGain.gain.value = volume;
  musicBus.gain.value = 0.8;
  delay.delayTime.value = 0.34;
  feedback.gain.value = 0.2;
  echoLevel.gain.value = 0.16;

  musicBus.connect(masterGain);
  musicBus.connect(delay);
  delay.connect(echoLevel);
  echoLevel.connect(masterGain);
  delay.connect(feedback);
  feedback.connect(delay);
  masterGain.connect(audioContext.destination);
  return true;
}

function createVoice(note, start, duration, type, level, detune = 0) {
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(midiToFrequency(note), start);
  oscillator.detune.setValueAtTime(detune, start);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(type === 'square' ? 1700 : 1100, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(level, start + (type === 'sine' ? 0.8 : 0.025));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(musicBus);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playChoirPad(start, root) {
  [root - 12, root + 3, root + 7].forEach((note, index) => {
    createVoice(note, start, 3.8, 'sine', 0.028, index === 1 ? -5 : 4);
  });
}

function playStep() {
  if (!audioContext || audioContext.state !== 'running') return;

  const biome = Math.floor((currentSector - 1) / 5) % 3;
  const sectorShift = (currentSector - 1) % 5;
  const root = ROOTS[biome] + sectorShift * 2;
  const degree = (PATTERN[step % PATTERN.length] + sectorShift) % SCALE.length;
  const octave = step % 8 === 4 || step % 8 === 7 ? 12 : 0;
  const note = root + SCALE[degree] + octave;
  const start = audioContext.currentTime + 0.04;

  if (step % 16 === 0) playChoirPad(start, root);
  if (step % 4 !== 3) createVoice(note, start, 0.24, step % 4 === 0 ? 'triangle' : 'square', 0.1);
  if (step % 4 === 0) createVoice(root - 12, start, 0.34, 'triangle', 0.08);
  step++;
}

function startTrack() {
  if (!audioContext || audioContext.state !== 'running') return;
  if (scheduler) window.clearInterval(scheduler);
  const biome = Math.floor((currentSector - 1) / 5) % 3;
  const bpm = [92, 82, 76][biome] + ((currentSector - 1) % 5) * 2;
  const stepDuration = 30000 / bpm;
  step = 0;
  playStep();
  scheduler = window.setInterval(playStep, stepDuration);
}

export async function startMusic(sector) {
  const sectorChanged = sector !== currentSector;
  currentSector = sector;
  if (!audioContext && !createAudioGraph()) return;
  const contextWasSuspended = audioContext.state !== 'running';
  try {
    await audioContext.resume();
  } catch {
    return;
  }
  if (sectorChanged || !scheduler || contextWasSuspended) startTrack();
}

export function setMusicSector(sector) {
  if (sector === currentSector) return;
  currentSector = sector;
  startTrack();
}

export function setMusicVolume(value) {
  volume = Math.max(0, Math.min(1, value));
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.04);
  }
}

function schedulePlasmaBurst() {
  const start = audioContext.currentTime + 0.01;
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();

  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(980, start);
  oscillator.frequency.exponentialRampToValueAtTime(145, start + 0.2);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2600, start);
  filter.frequency.exponentialRampToValueAtTime(500, start + 0.2);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(0.24, start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.23);

  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + 0.25);
}

export function playPlasmaBurst() {
  if (!audioContext) return;
  if (audioContext.state === 'running') {
    schedulePlasmaBurst();
    return;
  }
  audioContext.resume().then(schedulePlasmaBurst).catch(() => {});
}

const WEAPON_SOUNDS = {
  slash: { type: 'sawtooth', start: 620, end: 95, duration: 0.16, level: 0.12 },
  web: { type: 'triangle', start: 430, end: 125, duration: 0.3, level: 0.08 },
  guard: { type: 'square', start: 260, end: 82, duration: 0.2, level: 0.1 },
  drone: { type: 'sawtooth', start: 1280, end: 310, duration: 0.24, level: 0.09 },
  explosion: { type: 'triangle', start: 190, end: 42, duration: 0.32, level: 0.14 }
};

function scheduleWeaponSound(sound) {
  const start = audioContext.currentTime + 0.01;
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();

  oscillator.type = sound.type;
  oscillator.frequency.setValueAtTime(sound.start, start);
  oscillator.frequency.exponentialRampToValueAtTime(sound.end, start + sound.duration);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(sound.start * 2, start);
  filter.frequency.exponentialRampToValueAtTime(sound.end * 3, start + sound.duration);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(sound.level, start + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + sound.duration + 0.04);

  oscillator.connect(filter);
  filter.connect(envelope);
  envelope.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + sound.duration + 0.05);
}

export function playWeaponSound(weapon) {
  const sound = WEAPON_SOUNDS[weapon];
  if (!audioContext || !sound) return;
  if (audioContext.state === 'running') {
    scheduleWeaponSound(sound);
    return;
  }
  audioContext.resume().then(() => scheduleWeaponSound(sound)).catch(() => {});
}