// T6: Mini-Tests für XP-/Level-Kurve, Streak-Tiers, Game Over, Conquest-Eroberung.
// Start: `npm test` (node:test, keine Abhängigkeiten). Schreibt KEINE Dateien in data/.
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');

// ── Isolation: Persistenz, Historie und regions.json stubben ────────────────
const SRC = path.join(__dirname, '..', 'src');
function stub(file, exports) {
  const id = require.resolve(path.join(SRC, file));
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
stub('persistence.js', { load: () => null, save: () => {} });
stub('history.js', {
  RECORD_KEYS: [],
  describe: (summary, final) => ({ summary, final, newRecords: [], records: {}, runCount: 0 }),
  archive: (summary) => ({ summary, final: true, newRecords: [], records: {}, runCount: 1 }),
  getHistory: () => ({ runs: [], records: {} })
});

const TEST_REGION = { id: 'test-region', name: 'Testgebiet', centerX: 0, centerZ: 0 };
const REGIONS_PATH = path.join(__dirname, '..', 'data', 'regions.json');
const origRead = fs.readFileSync, origWrite = fs.writeFileSync;
fs.readFileSync = (p, ...a) => (path.resolve(String(p)) === REGIONS_PATH ? JSON.stringify([TEST_REGION]) : origRead(p, ...a));
fs.writeFileSync = (p, ...a) => { if (path.resolve(String(p)) !== REGIONS_PATH) return origWrite(p, ...a); };

const gameState = require('../src/gameState');
const conquest = require('../src/conquest');

// Events mitschneiden
let events = [];
gameState.setEmitter((event, data) => events.push({ event, data }));
const ofType = (t) => events.filter(e => e.event === t);

beforeEach(() => {
  gameState.resetRun(); // frischer State + neu gerollte Conquest-Challenges
  gameState.hideSummary();
  events = [];
});

// Streak-Timer (60 s) nicht offen lassen, sonst endet der Testlauf nicht
test.after(() => gameState.resetRun());

test('XP-Kurve: Level 1 braucht 100 XP, dann ×1.2', () => {
  const s = gameState.getPublicState();
  assert.equal(s.level, 1);
  assert.equal(s.xpToNextLevel, 100);
  for (let i = 0; i < 10; i++) gameState.recordKill('klein'); // Streak steigt mit → mehr als 100 XP
  const after = gameState.getPublicState();
  assert.equal(after.level, 2);
  assert.equal(after.xpToNextLevel, 120);
  assert.equal(after.teleportTickets, 1);
});

test('Mehrere Level-Ups auf einmal: Rest-XP korrekt, ein xp:gained mit Endstand', () => {
  gameState.recordQuest(); // 150 XP, ohne Multiplikator
  gameState.recordQuest(); // 300 gesamt → L2 (100) + L3 (120) = 220, Rest 80
  const s = gameState.getPublicState();
  assert.equal(s.level, 3);
  assert.equal(s.xp, 80);
  assert.equal(s.xpToNextLevel, 144);
  assert.equal(s.totalXpEarned, 300);
  assert.equal(ofType('level:up').length, 2);
  const gained = ofType('xp:gained');
  assert.equal(gained.length, 2);
  assert.equal(gained[1].data.xp, 80);
  assert.equal(gained[1].data.level, 3);
});

test('Streak-Tiers: Multiplikator auf Kill-XP, nicht auf Raw-XP', () => {
  const expected = [1, 1.5, 1.5, 1.5, 2]; // Streak 1..5
  expected.forEach((mult, i) => {
    const r = gameState.recordKill('klein');
    assert.equal(r.multiplier, mult, `Streak ${i + 1}`);
    assert.equal(r.xpEarned, Math.round(10 * mult));
  });
  const s = gameState.getPublicState();
  assert.equal(s.streakLabel, 'KILLING SPREE');
  assert.equal(s.bestStreak, 5);

  events = [];
  gameState.recordKrog(); // 15 XP raw trotz Streak ×2
  assert.equal(ofType('xp:gained')[0].data.multiplied, 15);
});

test('Boss zählt +3 Streak', () => {
  gameState.recordKill('boss');
  assert.equal(gameState.getPublicState().streak, 3);
});

test('B5: Game Over beendet Streak und setzt XP zurück', () => {
  for (let i = 0; i < 3; i++) gameState.recordKill('normal');
  events = [];
  gameState.triggerGameOver();
  const s = gameState.getPublicState();
  assert.equal(s.streak, 0);
  assert.equal(s.xp, 0);
  assert.equal(s.bestStreak, 3);
  const reset = ofType('streak:reset');
  assert.equal(reset.length, 1);
  assert.equal(reset[0].data.reason, 'gameover');
  assert.ok(s.pendingGameOverChoices.length >= 0);
});

test('B1: Eroberung vergibt Conquest-XP genau einmal – egal welcher Schritt zuletzt', () => {
  const st = conquest.getState().regions[TEST_REGION.id];
  assert.ok(st, 'Testgebiet hat Challenges');
  const { roll } = st;
  conquest.activateRegion(TEST_REGION.id);

  // Alles außer dem letzten Korok erledigen
  roll.shrineIds.forEach(id => conquest.completeShrineDirect(id));
  conquest.completeTower();
  for (const [tier, n] of Object.entries(roll.killRequirements)) {
    for (let i = 0; i < n; i++) gameState.recordKill(tier);
  }
  for (let i = 0; i < roll.korokRequired - 1; i++) gameState.recordKrog();
  assert.equal(ofType('conquest:regionConquered').length, 0, 'noch nicht erobert');

  const before = gameState.getPublicState().totalXpEarned;
  events = [];
  gameState.recordKrog(); // letzter Schritt
  assert.equal(ofType('conquest:regionConquered').length, 1);
  const conquestXp = ofType('xp:gained').filter(e => e.data.source === 'conquest');
  assert.equal(conquestXp.length, 1);
  assert.equal(conquestXp[0].data.multiplied, 500);
  assert.equal(gameState.getPublicState().totalXpEarned - before, 15 + 500);

  // Weitere Schritte lösen nichts mehr aus
  events = [];
  gameState.recordKrog();
  gameState.recordKill('klein');
  assert.equal(ofType('conquest:regionConquered').length, 0);
});

test('Conquest-Roll: klein/normal/stark immer, kein boss', () => {
  for (let i = 0; i < 20; i++) {
    gameState.resetRun();
    const req = conquest.getState().regions[TEST_REGION.id].roll.killRequirements;
    for (const t of ['klein', 'normal', 'stark']) assert.ok(req[t] >= 5 && req[t] <= 20);
    assert.ok(!('boss' in req));
    if ('miniboss' in req) assert.equal(req.miniboss, 1);
  }
});
