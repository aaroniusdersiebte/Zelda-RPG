// F1/F2: Run-Zusammenfassung + Run-Historie (data/history.json) mit Bestwerten.
const fs = require('fs');
const path = require('path');

const HISTORY_PATH = path.join(__dirname, '..', 'data', 'history.json');

// Werte, für die es „Neuer Rekord!" gibt (Schlüssel = Feld in der Zusammenfassung)
const RECORD_KEYS = ['level', 'totalKills', 'bestStreak', 'shrines', 'conqueredCount'];

let runs = null; // lazy geladen

function loadRuns() {
  if (runs) return runs;
  try {
    const data = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
    runs = Array.isArray(data.runs) ? data.runs : [];
  } catch {
    runs = [];
  }
  return runs;
}

function writeRuns() {
  fs.mkdirSync(path.dirname(HISTORY_PATH), { recursive: true });
  const tmp = HISTORY_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ runs }, null, 2));
  fs.renameSync(tmp, HISTORY_PATH);
}

// Bestwerte über alle archivierten Runs (optional ohne einen bestimmten Run)
function getRecords(excludeRunId = null) {
  const records = {};
  for (const key of RECORD_KEYS) records[key] = 0;
  for (const r of loadRuns()) {
    if (r.runId === excludeRunId) continue;
    for (const key of RECORD_KEYS) records[key] = Math.max(records[key], r[key] || 0);
  }
  return records;
}

// Welche Werte schlagen die bisherigen Bestwerte? Erst ab dem 2. Run (sonst wäre alles Rekord).
function findNewRecords(summary) {
  const hasPrevious = loadRuns().some(r => r.runId !== summary.runId);
  if (!hasPrevious) return [];
  const records = getRecords(summary.runId);
  return RECORD_KEYS.filter(key => (summary[key] || 0) > 0 && summary[key] > records[key]);
}

// Paket für das Overlay: Zusammenfassung + neue Rekorde + bisherige Bestwerte
function describe(summary, final) {
  return {
    summary,
    final, // true = Run wurde beendet (Reset), false = Zwischenstand
    newRecords: findNewRecords(summary),
    records: getRecords(summary.runId),
    runCount: loadRuns().filter(r => r.runId !== summary.runId).length + (final ? 1 : 0)
  };
}

// Run abschließen: in history.json eintragen (leere Runs werden nicht archiviert)
function archive(summary) {
  const info = describe(summary, true);
  if (summary.totalXpEarned > 0 && !loadRuns().some(r => r.runId === summary.runId)) {
    runs.push(summary);
    try { writeRuns(); } catch (e) { console.error('history.json konnte nicht gespeichert werden:', e); }
  }
  return info;
}

function getHistory() {
  return { runs: loadRuns(), records: getRecords() };
}

module.exports = { archive, describe, getHistory, RECORD_KEYS };
