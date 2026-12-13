// Original scores. Each four-bar phrase combines a low pedal, a delayed
// bell and a quiet upper voice. A single audio graph survives scene changes.
const scores = [
  [62, 69, 74, 76, 77, 76, 69, 65, 60, 67, 72, 74, 69, 65, 64, 60],
  [67, 74, 77, 79, 81, 77, 74, 0, 63, 70, 74, 75, 74, 70, 67, 0],
  [57, 64, 60, 59, 57, 64, 65, 60, 56, 65, 62, 59, 56, 62, 60, 59],
  [65, 72, 79, 77, 74, 72, 69, 65, 62, 69, 76, 74, 72, 69, 67, 64],
  [58, 65, 70, 74, 72, 70, 65, 62, 57, 64, 69, 72, 70, 69, 64, 60],
  [64, 71, 76, 74, 72, 71, 64, 0, 60, 67, 72, 71, 69, 65, 60, 0],
  [59, 66, 71, 73, 74, 78, 77, 72, 72, 77, 78, 74, 73, 71, 66, 59],
  [50, 57, 62, 63, 69, 63, 62, 57, 49, 56, 61, 62, 68, 62, 61, 56],
  [50, 57, 62, 57, 65, 64, 62, 57, 48, 55, 60, 55, 64, 60, 58, 55],
  [62, 69, 74, 76, 78, 76, 74, 69, 55, 62, 67, 71, 69, 66, 64, 62],
  [42,54,57,49,45,52,61,57,41,53,56,48,44,51,60,56],
];
const cues = {
  hit: [43, 35], heal: [72, 76, 79], magic: [76, 83, 88], win: [62, 69, 74, 77, 81],
  lose: [60, 56, 53, 48], match: [57, 69, 74, 81, 86, 93], page: [82], save: [72, 79], trap: [54, 48],
};

const key = 'moondeath.sound';
export const settings = {music: 40, effects: 52, motion: true};
try {
  const prefs = JSON.parse(localStorage.getItem(key) ?? '{}');
  for (const k of ['music','effects'] as const) {
    if (Number.isFinite(prefs[k])) settings[k] = Math.max(0, Math.min(100, prefs[k]));
  }
  settings.motion = prefs.motion ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
} catch { /* Private storage may be unavailable. */ }

let context: AudioContext | undefined;
let part = 0;
let step = 0;
let timer: number | undefined;
let musicBus: GainNode;
let effectsBus: GainNode;

export function updateSettings() {
  document.body.classList.toggle('still', !settings.motion);
  if (musicBus) musicBus.gain.value = settings.music / 100;
  if (effectsBus) effectsBus.gain.value = settings.effects / 100;
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Session only. */ }
}

export function playScore(index: number) {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    musicBus = context.createGain();
    effectsBus = context.createGain();
    musicBus.connect(context.destination);
    effectsBus.connect(context.destination);
    updateSettings();
  }
  if (context.state === 'suspended') void context.resume().catch(() => {});
  clearInterval(timer);
  if (index===11) return; // The last lines at the cold hearth are unscored.
  part = index;
  step = 0;
  const next = () => {
    if (document.hidden || !settings.music) return;
    const phrase = scores[part];
    const beat = step % phrase.length;
    const pitch = phrase[beat];
    if (beat % 4 === 0) note(musicBus, pitch - 24, 2.9, .115, 0, 'triangle');
    if (pitch) {
      note(musicBus, pitch, 1.65, .09);
      note(musicBus, pitch + 12, 1.1, .018, .19);
    }
    step++;
  };
  next();
  timer = window.setInterval(next, [530, 585, 392, 455, 630, 480, 495, 660, 240, 550, 194][part]);
}

function note(bus: GainNode, midi: number, length: number, volume: number, delay = 0, type: OscillatorType = 'sine') {
  if (!context) return;
  const start = context.currentTime + delay;
  const tone = context.createOscillator();
  const level = context.createGain();
  tone.type = type;
  tone.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  level.gain.setValueAtTime(.0001, start);
  level.gain.exponentialRampToValueAtTime(volume, start + .027);
  level.gain.exponentialRampToValueAtTime(.0001, start + length);
  tone.connect(level);
  level.connect(bus);
  tone.start(start);
  tone.stop(start + length + .05);
}

export function chime(cue: keyof typeof cues) {
  if (!context || !settings.effects) return;
  cues[cue].forEach((pitch, i) => note(effectsBus, pitch, cue === 'page' ? .1 : .56,
    cue === 'page' ? .035 : .18, i * .095, cue === 'hit' ? 'triangle' : 'sine'));
}
