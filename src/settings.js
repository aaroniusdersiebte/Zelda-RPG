// T4: Audio-Einstellungen (Lautstärke + Mute) getrennt für Steuerfenster und Overlay.
// Persistiert in data/settings.json (Laufzeitdaten, nicht versioniert).
const fs = require('fs');
const path = require('path');

const SETTINGS_PATH = path.join(__dirname, '..', 'data', 'settings.json');
const TARGETS = ['ui', 'overlay'];
const DEFAULTS = { audio: { ui: { volume: 0.6, muted: false }, overlay: { volume: 1, muted: false } } };

let settings = load();

function load() {
  try {
    const saved = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    const audio = {};
    for (const t of TARGETS) audio[t] = { ...DEFAULTS.audio[t], ...(saved.audio && saved.audio[t]) };
    return { ...saved, audio };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
}

function save() {
  try {
    fs.mkdirSync(path.dirname(SETTINGS_PATH), { recursive: true });
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
  } catch (e) {
    console.error('settings.json konnte nicht gespeichert werden:', e);
  }
}

function getAudio() {
  return settings.audio;
}

// update: { volume?: 0..1, muted?: bool } → null bei ungültigem Ziel
function setAudio(target, update = {}) {
  if (!TARGETS.includes(target)) return null;
  const cur = settings.audio[target];
  if (update.volume !== undefined) {
    const v = Number(update.volume);
    if (!Number.isFinite(v)) return null;
    cur.volume = Math.max(0, Math.min(1, v));
  }
  if (update.muted !== undefined) cur.muted = !!update.muted;
  save();
  return settings.audio;
}

module.exports = { getAudio, setAudio };
