// U6: Verlauf der letzten Aktionen (in-memory Ringpuffer, Basis für S1-Undo).
// Wird aus den Socket-Events abgeleitet (server.js leitet jedes emit hierher) –
// gameState.js muss dafür nicht angefasst werden.

const MAX_ENTRIES = 20;
let entries = [];
let nextId = 1;

const SOURCE_LABELS = {
  'kill:klein': 'Kill (klein)',
  'kill:normal': 'Kill (normal)',
  'kill:stark': 'Kill (stark)',
  'kill:miniboss': 'Kill (Miniboss)',
  'kill:boss': 'Kill (Boss)',
  'chest:normal': 'Truhe',
  'chest:treasure': 'Schatztruhe',
  krog: 'Korok',
  quest: 'Quest',
  cook: 'Kochen',
  shrine: 'Schrein beendet',
  conquest: 'Gebiet erobert'
};

function push(entry) {
  const e = { id: nextId++, at: Date.now(), ...entry };
  entries.push(e);
  if (entries.length > MAX_ENTRIES) entries = entries.slice(-MAX_ENTRIES);
  return e;
}

/** Leitet aus einem Socket-Event einen Log-Eintrag ab. Gibt den Eintrag oder null zurück. */
function observe(event, data = {}) {
  switch (event) {
    case 'xp:gained':
      return push({
        type: data.source || 'xp',
        label: SOURCE_LABELS[data.source] || data.source || 'XP',
        xp: data.multiplied ?? data.amount ?? 0,
        multiplier: data.streakMultiplier && data.streakMultiplier !== 1 ? data.streakMultiplier : null
      });
    case 'shrine:start':
      return push({ type: 'shrine:start', label: 'Schrein gestartet' });
    case 'ticket:used':
      return push({ type: 'teleport', label: 'Teleport', detail: `${data.tickets} übrig` });
    case 'gameover:start':
      return push({ type: 'gameover', label: 'Game Over' });
    case 'level:up':
      return push({ type: 'levelup', label: `Level ${data.newLevel}` });
    case 'run:reset':
      entries = [];
      return push({ type: 'reset', label: 'Run zurückgesetzt' });
    default:
      return null;
  }
}

function list() {
  return entries.slice();
}

module.exports = { observe, list, MAX_ENTRIES };
