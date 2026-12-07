const socket = io();
const $ = (id) => document.getElementById(id);

const levelNum        = $('level-number');
const xpTrack         = $('xp-bar-track');
const xpFill          = $('xp-bar-fill');
const xpGhost         = $('xp-bar-ghost');
const xpTip           = $('xp-bar-tip');
const xpCur           = $('xp-cur');
const xpMax           = $('xp-max');
const xpSection       = $('xp-section');
const streakSection   = $('streak-section');
const streakFlame     = $('streak-flame');
const streakCount     = $('streak-count');
const streakMult      = $('streak-mult');
const streakLabelEl   = $('streak-label');
const streakXpEl      = $('streak-xp');
const streakTimerFill = $('streak-timer-fill');
const tierBanner      = $('tier-banner');
const shrineSection   = $('shrine-section');
const shrineTime      = $('shrine-time');
const ticketsSection  = $('tickets-section');
const ticketsCount    = $('tickets-count');
const runTimeEl       = $('run-time');
const floatContainer  = $('float-container');
const hudEl           = $('hud');
const lvlFlash        = $('hud-levelup-flash');
const teleportFlash   = $('hud-teleport-flash');
const stage           = $('stage');
const stageTitle      = $('stage-title');
const stageSub        = $('stage-sub');
const stageCards      = $('stage-cards');
const vignette        = $('gameover-vignette');
const cqWidget        = $('conquest-widget');
const cqBanner        = $('conquest-banner');

const STREAK_DURATION = 60000; // ms

// SVG-Icons in alle Platzhalter setzen (D6)
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

// Hilfsfunktion: CSS-Animation per Klasse neu starten
function restart(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// ── Audio ─────────────────────────────────────────────────────
let audioCtx = null;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}
function tone(freq, t, dur, vol = 0.22, type = 'sine') {
  try {
    const ctx = audio(), osc = ctx.createOscillator(), g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t); osc.stop(t + dur + 0.01);
  } catch(e) {}
}
const sounds = {
  xp:         () => { const t = audio().currentTime; tone(880, t, 0.10, 0.08); },
  levelUp:    () => { const t = audio().currentTime; [523.25,659.25,783.99,1046.50].forEach((f,i) => tone(f, t+i*0.11, 0.30, 0.24)); },
  gameOver:   () => { const t = audio().currentTime; tone(440,t,0.40,0.30); tone(349.23,t+0.38,0.40,0.30); tone(293.66,t+0.74,0.70,0.30); tone(80,t+0.74,0.90,0.14,'sawtooth'); },
  shrineStart:() => { const t = audio().currentTime; tone(783.99,t,0.24,0.20); tone(1046.50,t+0.18,0.34,0.20); },
  shrineEnd:  () => { const t = audio().currentTime; tone(523.25,t,0.20,0.22); tone(659.25,t+0.13,0.20,0.22); tone(783.99,t+0.26,0.34,0.22); },
  teleport:   () => { const t = audio().currentTime; tone(1200,t,0.08,0.15); tone(900,t+0.07,0.14,0.12); },
  conquered:  () => { const t = audio().currentTime; [392,523.25,659.25,783.99,1046.5].forEach((f,i) => tone(f, t+i*0.13, i === 4 ? 0.8 : 0.3, 0.24, 'triangle')); },
  summary:    () => { const t = audio().currentTime; [392,493.88,587.33,783.99].forEach((f,i) => tone(f, t+i*0.16, i === 3 ? 1.0 : 0.35, 0.2, 'triangle')); },
  record:     () => { const t = audio().currentTime; [1046.5,1318.5,1568].forEach((f,i) => tone(f, t+i*0.08, 0.25, 0.14)); },
  shatter:    () => { const t = audio().currentTime; [1800,1400,2200,1100].forEach((f,i) => tone(f, t+i*0.03, 0.18, 0.08, 'square')); tone(90, t, 0.5, 0.2, 'sawtooth'); }
};

// ── State rendering ───────────────────────────────────────────
function renderState(s) {
  levelNum.textContent = s.level;
  setBarInstant(pctOf(s.xp, s.xpToNextLevel));
  setXpText(s.xp, s.xpToNextLevel);
  ticketsCount.textContent = s.teleportTickets;
  if (s.shrineBonusTimeLimit) shrineBonusLimit = s.shrineBonusTimeLimit;
  renderStreak(s.streak, s.streakMultiplier, s.streakLabel);
  lastTierLabel = s.streakLabel || '';
  if (s.shrineActive && !shrineInterval) startShrineDisplay(s.shrineStartedAt);
  if (!s.shrineActive && shrineInterval) stopShrineDisplay();
  runStartedAt = s.startedAt || null;
  updateRunTime();

  levelChoicePending = !!(s.pendingLevelUpChoices && s.pendingLevelUpChoices.length);
  levelNum.classList.toggle('levelup-pending', levelChoicePending);

  // Offene Auswahl nach (Re-)Connect wieder anzeigen, ohne Sound/Flash
  if (s.pendingGameOverChoices && s.pendingGameOverChoices.length) {
    if (stageMode !== 'gameover') showGameOver(s.pendingGameOverChoices, { quiet: true });
  } else if (s.pendingLevelUpChoices && s.pendingLevelUpChoices.length) {
    if (stageMode !== 'levelup') showLevelUpCards(s.pendingLevelUpChoices);
  } else if (stageMode) {
    hideStage();
  }

  if (s.conquest) {
    cq.activeRegionId = s.conquest.activeRegionId || null;
    cq.regions = s.conquest.regions || {};
    renderConquest(false);
  }
}

// ── XP-Bar (D7): Ghost-Balken, Partikel, Level-Up-Sequenz ─────
let barPct = 0;
let barChain = Promise.resolve();
let pendingLevelUps = 0;

const pctOf = (xp, max) => (max > 0 ? Math.min(100, xp / max * 100) : 100);

function setXpText(xp, max) {
  xpCur.textContent = xp;
  xpMax.textContent = max;
}

function setWidths(pct, fillTr, ghostTr) {
  xpFill.style.transition  = fillTr;
  xpTip.style.transition   = fillTr ? fillTr.replace('width', 'left') + ', opacity 0.3s' : 'opacity 0.3s';
  xpGhost.style.transition = ghostTr;
  xpFill.style.width  = pct + '%';
  xpTip.style.left    = pct + '%';
  xpGhost.style.width = pct + '%';
  xpTip.classList.toggle('on', pct > 0.5 && pct < 99.5);
  barPct = pct;
}

function setBarInstant(pct) {
  setWidths(pct, 'none', 'none');
  void xpFill.offsetWidth;
}

// Gewinn: Ghost springt vor, Füllung zieht nach
function barGain(pct) {
  setWidths(pct, 'width 600ms cubic-bezier(0.4,0,0.2,1) 300ms', 'width 150ms ease-out');
  spawnSparks(pct, 6);
}
// Verlust: Füllung fällt sofort, Ghost läuft verzögert nach
function barLoss(pct) {
  setWidths(pct, 'width 250ms ease-in', 'width 900ms ease-in 450ms');
}

function spawnSparks(pct, n) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div');
    s.className = 'xp-spark';
    s.style.left = pct + '%';
    s.style.setProperty('--dx', (Math.random() * 40 - 10).toFixed(0) + 'px');
    s.style.setProperty('--dy', (Math.random() * 40 - 20).toFixed(0) + 'px');
    s.style.animationDelay = (300 + Math.random() * 400).toFixed(0) + 'ms';
    xpTrack.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
}

function queueBar(fn) {
  barChain = barChain.then(fn).catch(() => {});
  return barChain;
}

function animateXp(targetPct, levelUps) {
  return queueBar(async () => {
    for (let i = 0; i < levelUps; i++) {
      // voll laufen → Burst → leeren
      setWidths(100, 'width 450ms cubic-bezier(0.4,0,0.2,1)', 'width 150ms ease-out');
      await wait(470);
      restart(xpTrack, 'burst');
      spawnSparks(100, 16);
      await wait(380);
      setBarInstant(0);
      await wait(60);
    }
    barGain(targetPct);
  });
}

// ── Streak (D8) ───────────────────────────────────────────────
const TIER_COLORS = {
  '':              '#ff8c00',
  'COMBO':         '#ffa020',
  'KILLING SPREE': '#ff6010',
  'UNSTOPPABLE':   '#ff2a10',
  'LEGENDARY':     '#c050ff',
  'GODLIKE':       '#40d0ff'
};
let lastTierLabel = '';

function renderStreak(streak, multiplier, label) {
  if (streak <= 0) { streakSection.classList.remove('on'); return; }
  streakSection.classList.add('on');
  streakCount.textContent = streak;
  const color = TIER_COLORS[label || ''] || TIER_COLORS[''];
  streakSection.style.setProperty('--tier', color);
  streakLabelEl.textContent = label || '';
  streakMult.textContent = multiplier > 1 ? `×${multiplier}` : '';

  const scale = Math.min(1 + streak * 0.03, 1.6);
  const glow  = Math.min(streak * 2, 18);
  streakFlame.style.transform = `scale(${scale})`;
  streakFlame.style.filter    = `drop-shadow(0 0 ${glow}px ${color})`;
}

function showTierBanner(label, multiplier) {
  const color = TIER_COLORS[label] || TIER_COLORS[''];
  tierBanner.style.setProperty('--tier', color);
  tierBanner.textContent = `${label}  ×${multiplier}`;
  restart(tierBanner, 'show');
  restart(hudEl, 'shake');
}

// Streak-Countdown — setInterval (in OBS zuverlässiger als RAF)
let streakTimerIntvl = null;
let streakLastKill   = null;
let streakXp = 0, streakXpDisplay = 0, countUpRaf = null;

function resetStreakTimer() {
  streakLastKill = Date.now();
  if (streakTimerIntvl) return;
  streakTimerIntvl = setInterval(() => {
    if (!streakLastKill) return;
    const remaining = Math.max(0, 1 - (Date.now() - streakLastKill) / STREAK_DURATION);
    streakTimerFill.style.width = (remaining * 100).toFixed(1) + '%';
    streakTimerFill.style.background =
      remaining > 0.60 ? '#40e060' : remaining > 0.35 ? '#e0c040' : remaining > 0.15 ? '#e07020' : '#e02020';
    if (remaining <= 0) stopStreakTimer();
  }, 50);
}
function stopStreakTimer() {
  if (streakTimerIntvl) { clearInterval(streakTimerIntvl); streakTimerIntvl = null; }
  streakLastKill = null;
  streakTimerFill.style.width = '0%';
}
function clearStreak() {
  streakSection.classList.remove('on');
  streakXp = 0; streakXpDisplay = 0;
  streakXpEl.textContent = '0 XP';
  if (countUpRaf) { cancelAnimationFrame(countUpRaf); countUpRaf = null; }
  stopStreakTimer();
  lastTierLabel = '';
}

function countUpStreakXp(target) {
  if (countUpRaf) cancelAnimationFrame(countUpRaf);
  const start = streakXpDisplay, diff = target - start;
  const dur = Math.min(280 + Math.abs(diff) * 0.3, 500);
  const t0 = performance.now();
  function step(now) {
    const p = Math.min((now - t0) / dur, 1), e = 1 - (1 - p) * (1 - p);
    streakXpDisplay = Math.round(start + diff * e);
    streakXpEl.textContent = `${streakXpDisplay} XP`;
    restart(streakXpEl, 'counting');
    if (p < 1) countUpRaf = requestAnimationFrame(step);
    else { streakXpDisplay = target; countUpRaf = null; }
  }
  countUpRaf = requestAnimationFrame(step);
}

// ── Floats (unter dem HUD, sinken nach unten) ─────────────────
function spawnFloat(text, cls, x) {
  const el = document.createElement('div');
  el.className = cls;
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top  = (hudEl.offsetHeight + 4) + 'px';
  floatContainer.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}
function spawnXpFloat(amount, multiplier) {
  const cls = multiplier >= 3 ? 'mul-3' : multiplier >= 2.5 ? 'mul-25' : multiplier >= 2 ? 'mul-2' : multiplier >= 1.5 ? 'mul-15' : 'mul-1';
  const text = multiplier > 1 ? `+${amount} XP ×${multiplier}` : `+${amount} XP`;
  const x = xpSection.offsetLeft + 40 + Math.random() * Math.max(0, xpSection.offsetWidth - 220);
  spawnFloat(text, 'xp-float ' + cls, x);
}
function spawnTicketFloat() {
  spawnFloat('–1', 'ticket-float', ticketsSection.offsetLeft + ticketsSection.offsetWidth / 2 - 12);
}

// ── Schrein ───────────────────────────────────────────────────
let shrineInterval = null, shrineStart = null, shrineBonusLimit = 360;

function startShrineDisplay(startedAt) {
  if (shrineInterval) clearInterval(shrineInterval);
  shrineStart = startedAt;
  shrineSection.classList.add('on');
  shrineSection.classList.remove('warning', 'nobonus');
  updateShrineTime();
  shrineInterval = setInterval(updateShrineTime, 100);
}
function stopShrineDisplay() {
  clearInterval(shrineInterval);
  shrineInterval = null; shrineStart = null;
  shrineSection.classList.remove('on', 'warning', 'nobonus');
}
function updateShrineTime() {
  if (!shrineStart) return;
  const elapsed = (Date.now() - shrineStart) / 1000;
  shrineTime.textContent = `${Math.floor(elapsed / 60)}:${Math.floor(elapsed % 60).toString().padStart(2, '0')}`;
  if (elapsed >= shrineBonusLimit) {
    shrineSection.classList.remove('warning');
    shrineSection.classList.add('nobonus');
  } else if (elapsed >= shrineBonusLimit * 0.75) {
    shrineSection.classList.add('warning');
  }
}

// ── Run-Timer (D10) ───────────────────────────────────────────
let runStartedAt = null;
function updateRunTime() {
  if (!runStartedAt) { runTimeEl.textContent = '0:00:00'; return; }
  const sec = Math.max(0, Math.floor((Date.now() - runStartedAt) / 1000));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  runTimeEl.textContent = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
setInterval(updateRunTime, 1000);

// ── Bühne: Level-Up-Karten (D3) & Game Over (D4) ──────────────
let stageMode = null;   // null | 'levelup' | 'gameover'
let stageHideTimer = null;
let levelUpShowTimer = null;
let levelChoicePending = false;

function makeCard(upg, i) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.id = upg.id;
  card.style.animationDelay = (i * 140) + 'ms';
  card.innerHTML = `
    <div class="card-back"></div>
    <div class="card-face">
      <div class="card-icon">${icon(upg.id)}</div>
      <div class="card-name"></div>
      <div class="card-desc"></div>
    </div>`;
  card.querySelector('.card-name').textContent = upg.name;
  card.querySelector('.card-desc').textContent = upg.description || '';
  return card;
}

function openStage(mode, title, sub, choices) {
  clearTimeout(stageHideTimer);
  stageMode = mode;
  stage.classList.toggle('gameover', mode === 'gameover');
  stageTitle.textContent = title;
  stageSub.textContent = sub;
  stageCards.innerHTML = '';
  (choices || []).forEach((u, i) => stageCards.appendChild(makeCard(u, i)));
  stage.classList.remove('on');
  void stage.offsetWidth;
  stage.classList.add('on');
}

function hideStage(delay = 0) {
  clearTimeout(stageHideTimer);
  stageHideTimer = setTimeout(() => {
    stage.classList.remove('on');
    vignette.classList.remove('flash', 'hold');
    stageMode = null;
    setTimeout(() => { if (!stageMode) stageCards.innerHTML = ''; }, 350);
  }, delay);
}

function showLevelUpCards(choices) {
  openStage('levelup', 'Level Up', 'Wähle eine Fähigkeit', choices);
}

function levelUpChosen(chosenId) {
  if (stageMode !== 'levelup') return;
  const cards = [...stageCards.children];
  const chosen = cards.find(c => c.dataset.id === chosenId);
  stageSub.textContent = chosen ? chosen.querySelector('.card-name').textContent : '';
  cards.forEach(c => c.classList.add(c === chosen ? 'chosen' : 'dissolve'));
  hideStage(2000);
}

function showGameOver(choices, { quiet = false } = {}) {
  if (!quiet) restart(vignette, 'flash');
  else vignette.classList.add('hold');
  openStage('gameover', 'Game Over',
    choices.length ? 'Eine Fähigkeit geht verloren …' : 'Fortschritt verloren', choices);
  if (!choices.length) hideStage(3500);
}

function shatter(card) {
  const face = card.querySelector('.card-face');
  const j = () => (Math.random() * 14 - 7);
  const cx = 50 + j(), cy = 50 + j();
  const rim = [[0,0],[50+j(),0],[100,0],[100,50+j()],[100,100],[50+j(),100],[0,100],[0,50+j()]];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length];
    const shard = document.createElement('div');
    shard.className = 'shard';
    shard.style.clipPath = `polygon(${cx}% ${cy}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`;
    const mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
    shard.style.setProperty('--sx', (mx * 4 + j() * 3).toFixed(0) + 'px');
    shard.style.setProperty('--sy', (my * 3 - 40).toFixed(0) + 'px');
    shard.style.setProperty('--sr', (Math.random() * 120 - 60).toFixed(0) + 'deg');
    shard.appendChild(face.cloneNode(true));
    card.appendChild(shard);
  });
  card.classList.add('shattered');
}

function gameOverChosen(removedId) {
  if (stageMode !== 'gameover') return;
  const cards = [...stageCards.children];
  const lost = cards.find(c => c.dataset.id === removedId);
  if (lost) {
    stageSub.textContent = `${lost.querySelector('.card-name').textContent} verloren`;
    shatter(lost);
    sounds.shatter();
  }
  cards.forEach(c => { if (c !== lost) c.classList.add('survive'); });
  hideStage(2400);
}

// ── Conquest (D5) ─────────────────────────────────────────────
const cq = { activeRegionId: null, regions: {}, names: {} };
const cqLast = {};

function loadRegionNames() {
  fetch('/api/regions').then(r => r.json()).then(({ regions }) => {
    cq.names = {};
    (regions || []).forEach(r => { cq.names[r.id] = r.name; });
    renderConquest(false);
  }).catch(() => {});
}

function setChip(id, html, done, bump) {
  const chip = $(id);
  const b = chip.querySelector('b');
  if (cqLast[id] !== html) {
    b.innerHTML = html;
    if (bump && cqLast[id] !== undefined) restart(chip, 'bump');
    cqLast[id] = html;
  }
  chip.classList.toggle('done', !!done);
}

function renderConquest(bump = true) {
  const id = cq.activeRegionId;
  const rs = id && cq.regions[id];
  if (!rs || !rs.roll || !rs.progress) { cqWidget.classList.remove('on'); return; }
  const { roll, progress } = rs;

  $('cq-name').textContent = cq.names[id] || 'Gebiet';
  cqWidget.classList.toggle('conquered', !!rs.conquered);

  const shReq = roll.shrineIds.length;
  const shDone = progress.shrinesDone.filter(s => roll.shrineIds.includes(s)).length;
  setChip('cq-shrines', `${shDone}/${shReq}`, shDone >= shReq, bump);

  let kReq = 0, kDone = 0;
  for (const [tier, req] of Object.entries(roll.killRequirements)) {
    kReq += req;
    kDone += Math.min(progress.killsDone[tier] || 0, req);
  }
  setChip('cq-kills', `${kDone}/${kReq}`, kDone >= kReq, bump);

  $('cq-tower').style.display = roll.towerRequired ? '' : 'none';
  setChip('cq-tower', progress.towerDone ? ICONS.check : '0/1', progress.towerDone, bump);

  const koDone = Math.min(progress.koroksDone, roll.korokRequired);
  setChip('cq-koroks', `${koDone}/${roll.korokRequired}`, koDone >= roll.korokRequired, bump);

  cqWidget.classList.add('on');
}

function showConqueredBanner(name, xpBonus) {
  $('cb-name').textContent = name || 'Gebiet';
  $('cb-xp').textContent = `+${xpBonus} XP`;
  restart(cqBanner, 'show');
  sounds.conquered();
}

// ── F1: Run-Zusammenfassung (Endscreen) ──────────────────────
const summaryEl = $('summary');
const TIER_NAMES = { klein: 'Klein', normal: 'Normal', stark: 'Stark', miniboss: 'Miniboss', boss: 'Boss' };

function fmtDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

function recBadge(el, key, value, newRecords, records) {
  el.className = 'sum-rec';
  if (newRecords.includes(key)) { el.classList.add('new'); el.textContent = 'Neuer Rekord!'; }
  else if (records[key] > 0 && records[key] > value) el.textContent = `Rekord: ${records[key]}`;
  else el.textContent = '';
}

function showSummary({ summary: s, final, newRecords = [], records = {}, runCount = 0, quiet = false }) {
  $('sum-kicker').textContent = final ? (runCount > 0 ? `Run #${runCount}` : '') : 'Zwischenstand';
  $('sum-title').textContent = final ? 'Run beendet' : 'Run-Zusammenfassung';
  $('sum-level-num').textContent = s.level;
  recBadge($('sum-rec-level'), 'level', s.level, newRecords, records);

  const killDetail = Object.entries(s.kills || {})
    .filter(([, n]) => n > 0)
    .map(([t, n]) => `${n} ${TIER_NAMES[t] || t}`).join(' · ');

  const stats = [
    { key: 'totalKills',     ico: 'sword',     label: 'Kills',       value: s.totalKills, detail: killDetail },
    { key: 'bestStreak',     ico: 'flame',     label: 'Beste Streak', value: s.bestStreak },
    { key: 'shrines',        ico: 'shrine',    label: 'Schreine',    value: s.shrines },
    { key: 'conqueredCount', ico: 'crown',     label: 'Gebiete',     value: s.conqueredCount },
    { key: null,             ico: 'hourglass', label: 'Laufzeit',    value: fmtDuration(s.durationSec || 0) },
    { key: null,             ico: 'trophy',    label: 'Gesamt-XP',   value: s.totalXpEarned }
  ];

  const grid = $('sum-grid');
  grid.innerHTML = '';
  stats.forEach((st, i) => {
    const box = document.createElement('div');
    box.className = 'sum-stat';
    box.style.animationDelay = (250 + i * 110) + 'ms';
    box.innerHTML = `<div class="sum-label">${icon(st.ico)}<span></span></div>
      <div class="sum-value"></div><div class="sum-detail"></div><i class="sum-rec"></i>`;
    box.querySelector('.sum-label span').textContent = st.label;
    box.querySelector('.sum-value').textContent = st.value;
    box.querySelector('.sum-detail').textContent = st.detail || '';
    if (st.key) {
      recBadge(box.querySelector('.sum-rec'), st.key, st.value, newRecords, records);
      if (newRecords.includes(st.key)) box.classList.add('record');
    }
    grid.appendChild(box);
  });

  const regions = $('sum-regions');
  regions.innerHTML = '';
  if (s.conqueredNames && s.conqueredNames.length) {
    regions.append('Erobert: ');
    s.conqueredNames.forEach((n, i) => {
      if (i) regions.append(' · ');
      const b = document.createElement('b');
      b.textContent = n;
      regions.appendChild(b);
    });
  }

  const wasOn = summaryEl.classList.contains('on');
  summaryEl.classList.remove('on');
  void summaryEl.offsetWidth;
  summaryEl.classList.add('on');
  if (!wasOn && !quiet) {
    sounds.summary();
    if (newRecords.length) setTimeout(sounds.record, 1100);
  }
}

function hideSummary() {
  summaryEl.classList.remove('on');
}

// ── Teleport ─────────────────────────────────────────────────
function animateTeleportUse() {
  restart(teleportFlash, 'active');
  restart(ticketsCount, 'used');
  spawnTicketFloat();
  sounds.teleport();
}

// ── Socket Events ─────────────────────────────────────────────
socket.on('connect', loadRegionNames);
socket.on('state:full', renderState);

socket.on('xp:gained', ({ multiplied, streakMultiplier, source, xp, xpToNextLevel, level }) => {
  spawnXpFloat(multiplied, streakMultiplier);
  sounds.xp();
  if (source && source.startsWith('kill:') && streakSection.classList.contains('on')) {
    streakXp += multiplied;
    countUpStreakXp(streakXp);
  }
  const ups = pendingLevelUps;
  pendingLevelUps = 0;
  animateXp(pctOf(xp, xpToNextLevel), ups);
  setXpText(xp, xpToNextLevel);
  levelNum.textContent = level;
});

socket.on('level:up', ({ newLevel, choices }) => {
  pendingLevelUps += 1;
  levelNum.textContent = newLevel;
  restart(levelNum, 'bump');
  levelChoicePending = true;
  setTimeout(() => {
    levelNum.classList.remove('bump');
    levelNum.classList.toggle('levelup-pending', levelChoicePending);
  }, 650);
  restart(lvlFlash, 'active');
  sounds.levelUp();
  // Karten nach der Bar-Animation einblenden (bei Mehrfach-Level-Up gilt die letzte Auswahl)
  clearTimeout(levelUpShowTimer);
  levelUpShowTimer = setTimeout(() => {
    if (stageMode !== 'gameover' && choices && choices.length) showLevelUpCards(choices);
  }, 1100);
});

socket.on('level:choiceMade', ({ chosenId }) => {
  clearTimeout(levelUpShowTimer);
  levelChoicePending = false;
  levelNum.classList.remove('levelup-pending');
  levelUpChosen(chosenId);
});

socket.on('streak:update', ({ streak, multiplier, label }) => {
  renderStreak(streak, multiplier, label);
  resetStreakTimer();
  if (label && label !== lastTierLabel) showTierBanner(label, multiplier);
  lastTierLabel = label || '';
});

socket.on('streak:reset', clearStreak);

socket.on('shrine:start', ({ startedAt, bonusTimeLimit }) => {
  if (bonusTimeLimit) shrineBonusLimit = bonusTimeLimit;
  startShrineDisplay(startedAt);
  sounds.shrineStart();
});
socket.on('shrine:end', () => { stopShrineDisplay(); sounds.shrineEnd(); });

socket.on('ticket:granted', ({ tickets }) => { ticketsCount.textContent = tickets; });
socket.on('ticket:used',    ({ tickets }) => { ticketsCount.textContent = tickets; animateTeleportUse(); });

socket.on('gameover:start', ({ choices, xpToNextLevel }) => {
  sounds.gameOver();
  queueBar(() => barLoss(0));
  if (xpToNextLevel) setXpText(0, xpToNextLevel);
  clearStreak();
  clearTimeout(levelUpShowTimer);
  showGameOver(choices || []);
});
socket.on('gameover:choiceMade', ({ removedId }) => gameOverChosen(removedId));

socket.on('run:reset', () => {
  stopShrineDisplay();
  clearStreak();
  levelNum.classList.remove('levelup-pending');
  pendingLevelUps = 0;
  setBarInstant(0);
  // state:full folgt direkt danach
});

socket.on('run:summary', showSummary);
socket.on('run:summaryHide', hideSummary);

// Conquest
socket.on('conquest:activated', ({ regionId, roll, progress }) => {
  const prev = cq.regions[regionId] || {};
  cq.regions[regionId] = { ...prev, roll: roll || prev.roll, progress: progress || prev.progress };
  cq.activeRegionId = regionId;
  renderConquest(false);
});
socket.on('conquest:deactivated', () => { cq.activeRegionId = null; renderConquest(false); });
socket.on('conquest:progressUpdate', ({ regionId, progress, conquered }) => {
  if (!cq.regions[regionId]) return;
  cq.regions[regionId].progress = progress;
  cq.regions[regionId].conquered = conquered;
  if (regionId === cq.activeRegionId) renderConquest(true);
});
socket.on('conquest:regionConquered', ({ regionId, name, xpBonus }) => {
  if (cq.regions[regionId]) cq.regions[regionId].conquered = true;
  renderConquest(false);
  showConqueredBanner(name || cq.names[regionId], xpBonus);
});
socket.on('conquest:regionCreated', ({ region, runState }) => {
  if (region) cq.names[region.id] = region.name;
  if (region && runState) cq.regions[region.id] = runState;
});
socket.on('conquest:regionUpdated', (region) => {
  if (region) { cq.names[region.id] = region.name; renderConquest(false); }
});
socket.on('conquest:regionDeleted', ({ regionId }) => {
  delete cq.names[regionId];
  delete cq.regions[regionId];
  if (cq.activeRegionId === regionId) cq.activeRegionId = null;
  renderConquest(false);
});
