const socket = io();

// DOM refs — XP in persistentem Header
const levelNum       = document.getElementById('xp-level-number');
const xpFill         = document.getElementById('xp-bar-fill');
const xpNumbers      = document.getElementById('xp-numbers');
const ticketsMini    = document.getElementById('xp-tickets-count');
const upgradesGrid   = document.getElementById('upgrades-grid');
const noUpgrades     = document.getElementById('no-upgrades');
const streakDisplay  = document.getElementById('streak-display');
const streakFlame    = document.getElementById('streak-flame');
const streakCount    = document.getElementById('streak-count');
const streakLabel    = document.getElementById('streak-label');
const shrineDisplay  = document.getElementById('shrine-display');
const shrineTime     = document.getElementById('shrine-time');
const shrineStatus   = document.getElementById('shrine-status');
const ticketsCount   = document.getElementById('tickets-count');
const levelupModal   = document.getElementById('levelup-modal');
const levelupCards   = document.getElementById('levelup-cards');
const gameoverModal  = document.getElementById('gameover-modal');
const gameoverCards  = document.getElementById('gameover-cards');
const gameoverFlash  = document.getElementById('gameover-flash');
const btnReset       = document.getElementById('btn-reset');
const btnSummary     = document.getElementById('btn-summary');

// Stats
const statKills   = document.getElementById('stat-kills');
const statChests  = document.getElementById('stat-chests');
const statKrogs   = document.getElementById('stat-krogs');
const statQuests  = document.getElementById('stat-quests');
const statCooks   = document.getElementById('stat-cooks');
const statShrines = document.getElementById('stat-shrines');
const statTotalXp = document.getElementById('stat-total-xp');
const statBestStreak = document.getElementById('stat-best-streak');

let shrineInterval = null;
let shrineStartedAt = null;
let shrineBonusLimit = 360; // s, kommt vom Server (SHRINE_BONUS_TIME_LIMIT)
let currentUpgrades = [];

// ── State Rendering ──────────────────────────────────────────
function renderState(s) {
  levelNum.textContent = s.level;
  const pct = s.xpToNextLevel > 0 ? (s.xp / s.xpToNextLevel * 100).toFixed(1) : 100;
  xpFill.style.width = pct + '%';
  xpNumbers.textContent = `${s.xp} / ${s.xpToNextLevel} XP`;
  ticketsCount.textContent = s.teleportTickets;
  if (ticketsMini) ticketsMini.textContent = s.teleportTickets;
  setTeleportButton(s.teleportTickets);
  setShrineButton(s.shrineActive);
  renderUpgrades(s.ownedUpgrades);
  renderStreak(s.streak, s.streakMultiplier, s.streakLabel);

  statKills.textContent = Object.values(s.kills).reduce((a, b) => a + b, 0);
  statChests.textContent = s.chestsOpened;
  statKrogs.textContent = s.krogsFound;
  statQuests.textContent = s.questsCompleted;
  statCooks.textContent = s.cookSuccesses;
  statShrines.textContent = s.shrinesCompleted;
  statTotalXp.textContent = s.totalXpEarned;
  statBestStreak.textContent = s.bestStreak || 0;

  if (s.shrineBonusTimeLimit) shrineBonusLimit = s.shrineBonusTimeLimit;
  if (s.shrineActive && !shrineInterval) {
    startShrineDisplay(s.shrineStartedAt);
  }

  if (s.pendingLevelUpChoices && s.pendingLevelUpChoices.length > 0) {
    showLevelUpModal(s.pendingLevelUpChoices);
  }
  if (s.pendingGameOverChoices && s.pendingGameOverChoices.length > 0) {
    showGameOverModal(s.pendingGameOverChoices);
  }
}

// ── Upgrades: Katalog vom Server (U3), gesperrte ausgegraut (U4) ──
const upgradesTitle = document.getElementById('upgrades-title');
let upgradeCatalog = [];      // [{ id, name, icon, description, type }]
let prevOwned = null;         // für Einblend-Animation nur bei neu erhaltenen

fetch('/api/upgrades')
  .then(r => r.json())
  .then(list => {
    upgradeCatalog = list.filter(u => u.type !== 'extra');
    renderUpgrades(currentUpgrades);
  })
  .catch(() => {});

function renderUpgrades(ownedUpgrades) {
  currentUpgrades = ownedUpgrades || [];
  const owned = new Set(currentUpgrades);
  upgradesGrid.innerHTML = '';

  // Katalog noch nicht geladen → nur Besitz anzeigen
  const catalog = upgradeCatalog.length
    ? upgradeCatalog
    : currentUpgrades.map(id => ({ id, name: id, icon: '❓' }));

  if (catalog.length === 0) {
    upgradesGrid.appendChild(noUpgrades);
  }

  catalog.forEach(info => {
    const has = owned.has(info.id);
    const card = document.createElement('div');
    card.className = 'upgrade-card' + (has ? '' : ' locked');
    if (has && prevOwned && !prevOwned.has(info.id)) card.classList.add('new');
    if (info.description) card.title = info.description + (has ? '' : ' (gesperrt)');
    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.textContent = info.icon;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = info.name;
    card.append(icon, name);
    upgradesGrid.appendChild(card);
  });

  const total = upgradeCatalog.length;
  const ownedCount = upgradeCatalog.filter(u => owned.has(u.id)).length;
  upgradesTitle.innerHTML = 'Fähigkeiten' + (total ? `<span class="upgrade-count">${ownedCount} / ${total}</span>` : '');
  if (upgradeCatalog.length) prevOwned = owned;
}

// ── Streak ────────────────────────────────────────────────────
function renderStreak(streak, multiplier, label) {
  if (streak <= 0) {
    streakDisplay.classList.add('inactive');
    return;
  }
  streakDisplay.classList.remove('inactive');
  streakCount.textContent = streak;
  streakLabel.textContent = label || 'STREAK';

  const scale = Math.min(1 + streak * 0.04, 2.0);
  const glow = Math.min(streak * 2, 20);
  streakFlame.style.transform = `scale(${scale})`;
  streakFlame.style.filter = `drop-shadow(0 0 ${glow}px #ff6600)`;

  if (multiplier >= 3.0) streakCount.style.color = '#ff2000';
  else if (multiplier >= 2.5) streakCount.style.color = '#ff4010';
  else if (multiplier >= 2.0) streakCount.style.color = '#ff7010';
  else if (multiplier >= 1.5) streakCount.style.color = '#ffa020';
  else streakCount.style.color = '#ff8c00';
}

// ── Shrine Timer ──────────────────────────────────────────────
function startShrineDisplay(startedAt) {
  shrineStartedAt = startedAt;
  shrineDisplay.classList.add('active');
  shrineStatus.textContent = 'Läuft...';
  shrineTime.textContent = '0:00';
  shrineInterval = setInterval(updateShrineTime, 100);
  updateShrineTime();
}

function stopShrineDisplay() {
  clearInterval(shrineInterval);
  shrineInterval = null;
  shrineStartedAt = null;
  shrineDisplay.classList.remove('active', 'warning', 'nobonus');
  shrineTime.textContent = '–';
  shrineStatus.textContent = 'Inaktiv';
}

function updateShrineTime() {
  if (!shrineStartedAt) return;
  const elapsed = (Date.now() - shrineStartedAt) / 1000;
  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60).toString().padStart(2, '0');
  shrineTime.textContent = `${mins}:${secs}`;
  if (elapsed >= shrineBonusLimit) {
    shrineDisplay.classList.remove('warning');
    shrineDisplay.classList.add('nobonus');
    shrineStatus.textContent = 'Kein Bonus mehr';
  } else if (elapsed >= shrineBonusLimit * 0.75) {
    shrineDisplay.classList.add('warning');
    shrineStatus.textContent = 'Bonus läuft ab!';
  }
}

// ── Level Up Modal ────────────────────────────────────────────
function showLevelUpModal(choices) {
  levelupCards.innerHTML = '';
  levelupModal.classList.add('active');

  choices.forEach((upg, i) => {
    const card = document.createElement('div');
    card.className = 'choice-card';
    card.innerHTML = `
      <span class="card-icon">${upg.icon}</span>
      <span class="card-name">${upg.name}</span>
      <span class="card-desc">${upg.description}</span>
    `;
    card.addEventListener('click', () => chooseLevelUpUpgrade(upg.id, card));
    levelupCards.appendChild(card);

    // Staggered slide-in
    setTimeout(() => card.classList.add('visible'), 60 + i * 80);
  });
}

function chooseLevelUpUpgrade(upgradeId, cardEl) {
  cardEl.classList.add('selected');
  spawnParticles(cardEl);

  fetch(`/api/levelup/choose/${upgradeId}`, { method: 'POST' })
    .then(() => {
      setTimeout(() => {
        levelupModal.classList.remove('active');
        levelupCards.innerHTML = '';
      }, 400);
    });
}

function spawnParticles(cardEl) {
  const rect = cardEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < 14; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const angle = (i / 14) * Math.PI * 2;
    const dist = 60 + Math.random() * 60;
    p.style.left = cx + 'px';
    p.style.top = cy + 'px';
    p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    p.style.background = Math.random() > 0.5 ? '#f0c040' : '#fff';
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}

// ── Game Over Modal ───────────────────────────────────────────
function showGameOverModal(choices) {
  gameoverCards.innerHTML = '';
  gameoverModal.classList.add('active');

  gameoverFlash.classList.remove('active');
  void gameoverFlash.offsetWidth;
  gameoverFlash.classList.add('active');

  if (choices.length === 0) {
    // No upgrades to remove, just close after a moment
    const msg = document.createElement('p');
    msg.style.cssText = 'color:var(--muted);font-size:14px;margin-top:20px;';
    msg.textContent = 'Keine Fähigkeiten zum Entfernen.';
    gameoverCards.appendChild(msg);
    setTimeout(() => gameoverModal.classList.remove('active'), 2500);
    return;
  }

  choices.forEach(upg => {
    const card = document.createElement('div');
    card.className = 'removal-card';
    card.innerHTML = `
      <span class="card-icon">${upg.icon}</span>
      <span class="card-name">${upg.name}</span>
      <span class="card-desc">${upg.description}</span>
      <div class="skull-overlay">💀</div>
    `;
    card.addEventListener('click', () => chooseGameOverRemoval(upg.id, card, choices));
    gameoverCards.appendChild(card);
  });
}

function chooseGameOverRemoval(upgradeId, chosenCard, allCards) {
  // Dismiss all cards visually
  gameoverCards.querySelectorAll('.removal-card').forEach(c => {
    if (c !== chosenCard) c.classList.add('dismissed');
  });

  fetch(`/api/gameover/choose/${upgradeId}`, { method: 'POST' })
    .then(() => {
      setTimeout(() => {
        gameoverModal.classList.remove('active');
        gameoverCards.innerHTML = '';
      }, 800);
    });
}

// ── Reset ─────────────────────────────────────────────────────
btnReset.addEventListener('click', () => {
  if (!confirm('Run wirklich zurücksetzen?')) return;
  fetch('/api/run/reset', { method: 'POST' }).then(r => r.json()).then(d => renderState(d.state));
});

// ── U1: Steuer-Buttons (Fallback zum Stream Deck) ─────────
const actionShrine   = document.getElementById('action-shrine');
const actionTeleport = document.getElementById('action-teleport');
const actionGameover = document.getElementById('action-gameover');
let shrineActiveUi = false;

const ACTION_URLS = {
  'kill:klein': '/api/kill/klein', 'kill:normal': '/api/kill/normal', 'kill:stark': '/api/kill/stark',
  'kill:miniboss': '/api/kill/miniboss', 'kill:boss': '/api/kill/boss',
  'chest:normal': '/api/chest/normal', 'chest:treasure': '/api/chest/treasure',
  krog: '/api/krog', quest: '/api/quest', cook: '/api/cook', teleport: '/api/teleport'
};

function setShrineButton(active) {
  shrineActiveUi = !!active;
  actionShrine.textContent = shrineActiveUi ? 'Schrein Ende' : 'Schrein Start';
  actionShrine.classList.toggle('on', shrineActiveUi);
}

function setTeleportButton(tickets) {
  actionTeleport.disabled = !(tickets > 0);
  actionTeleport.textContent = `Teleport (${tickets ?? 0})`;
}

document.querySelectorAll('#action-bar .action-btn[data-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    const url = action === 'shrine'
      ? (shrineActiveUi ? '/api/shrine/end' : '/api/shrine/start')
      : ACTION_URLS[action];
    if (!url) return;
    btn.classList.remove('flash');
    void btn.offsetWidth;
    btn.classList.add('flash');
    setTimeout(() => btn.classList.remove('flash'), 150);
    fetch(url, { method: 'POST' }).catch(() => {});
  });
});

// Game Over: 1 s gedrückt halten (Schutz gegen Fehlklick)
let gameoverHold = null;
function cancelGameoverHold() {
  clearTimeout(gameoverHold);
  gameoverHold = null;
  actionGameover.classList.remove('holding');
}
actionGameover.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  actionGameover.classList.add('holding');
  gameoverHold = setTimeout(() => {
    cancelGameoverHold();
    fetch('/api/gameover', { method: 'POST' }).catch(() => {});
  }, 1000);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => actionGameover.addEventListener(ev, cancelGameoverHold));

// ── U6: Verlauf ───────────────────────────────────────────────
const logList = document.getElementById('log-list');
const LOG_MAX = 10;

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function logItem(entry, fresh) {
  const li = document.createElement('li');
  li.className = `log-${(entry.type || '').split(':')[0]}` + (fresh ? ' fresh' : '');
  const time = document.createElement('span');
  time.className = 'log-time';
  time.textContent = formatTime(entry.at);
  const label = document.createElement('span');
  label.className = 'log-label';
  label.textContent = entry.label + (entry.detail ? ` · ${entry.detail}` : '');
  const xp = document.createElement('span');
  xp.className = 'log-xp';
  if (entry.xp) {
    xp.textContent = `+${entry.xp}`;
    if (entry.multiplier) {
      const m = document.createElement('small');
      m.textContent = `×${entry.multiplier}`;
      xp.appendChild(m);
    }
  }
  li.append(time, label, xp);
  return li;
}

function renderLog(entries) {
  logList.innerHTML = '';
  const recent = entries.slice(-LOG_MAX).reverse();
  if (recent.length === 0) {
    logList.innerHTML = '<li class="log-empty">Noch keine Aktionen</li>';
    return;
  }
  recent.forEach(e => logList.appendChild(logItem(e, false)));
}

socket.on('log:full', renderLog);
socket.on('log:entry', ({ entry, stats }) => {
  logList.querySelector('.log-empty')?.remove();
  logList.prepend(logItem(entry, true));
  while (logList.children.length > LOG_MAX) logList.lastChild.remove();
  if (stats) {
    statChests.textContent = stats.chestsOpened;
    statKrogs.textContent = stats.krogsFound;
    statQuests.textContent = stats.questsCompleted;
    statCooks.textContent = stats.cookSuccesses;
    statShrines.textContent = stats.shrinesCompleted;
    setShrineButton(stats.shrineActive);
    setTeleportButton(stats.teleportTickets);
  }
});

// ── F1: Endscreen im Overlay ein-/ausblenden ─────────────────
btnSummary.addEventListener('click', () => {
  fetch('/api/summary/toggle', { method: 'POST' });
});
socket.on('run:summary', () => btnSummary.classList.add('active'));
socket.on('run:summaryHide', () => btnSummary.classList.remove('active'));
socket.on('disconnect', () => btnSummary.classList.remove('active'));

// ── Fenster-Buttons (nur in Electron vorhanden) ───────────────
if (window.windowControls) {
  document.getElementById('win-min').addEventListener('click', () => window.windowControls.minimize());
  document.getElementById('win-max').addEventListener('click', () => window.windowControls.toggleMaximize());
  document.getElementById('win-close').addEventListener('click', () => window.windowControls.close());
} else {
  document.getElementById('window-controls').style.display = 'none';
}

// ── Socket Events ─────────────────────────────────────────────
let mapInitialized = false;
socket.on('state:full', (s) => {
  renderState(s);
  if (window.mapModule) {
    window.mapModule.setConquestState(s.conquest);
    if (!mapInitialized) {
      mapInitialized = true;
      window.mapModule.loadMapData();
      window.mapModule.initSocketEvents(socket);
    }
  }
});

socket.on('level:up', ({ newLevel, choices }) => {
  levelNum.textContent = newLevel;

  xpFill.classList.remove('level-up-flash');
  void xpFill.offsetWidth;
  xpFill.classList.add('level-up-flash');

  window.sfx?.levelUp();

  if (choices && choices.length > 0) {
    showLevelUpModal(choices);
  }
});

socket.on('streak:update', ({ streak, multiplier, label, totalKills, bestStreak }) => {
  renderStreak(streak, multiplier, label);
  if (totalKills !== undefined) statKills.textContent = totalKills;
  if (bestStreak !== undefined) statBestStreak.textContent = bestStreak;
  window.sfx?.streakUp(streak);
});

socket.on('streak:reset', ({ reason } = {}) => {
  streakDisplay.classList.add('inactive');
  streakCount.textContent = '0';
  streakFlame.style.transform = 'scale(1)';
  streakFlame.style.filter = 'none';
  if (reason !== 'gameover') window.sfx?.streakReset();
});

socket.on('shrine:start', ({ startedAt, bonusTimeLimit }) => {
  if (bonusTimeLimit) shrineBonusLimit = bonusTimeLimit;
  startShrineDisplay(startedAt);
  setShrineButton(true);
  window.sfx?.shrineStart();
});
socket.on('shrine:end', ({ bonusXp, totalXp }) => {
  stopShrineDisplay();
  setShrineButton(false); // Schrein-Zähler kommt über log:entry (stats)
  window.sfx?.shrineEnd();
});

socket.on('gameover:start', ({ choices, xpToNextLevel }) => {
  window.sfx?.gameOver();
  showGameOverModal(choices);
  // Drain XP bar
  xpFill.style.transition = 'width 800ms ease-in';
  xpFill.style.width = '0%';
  xpNumbers.textContent = `0 / ${xpToNextLevel} XP`;
});

socket.on('ticket:used', ({ tickets }) => {
  ticketsCount.textContent = tickets;
  if (ticketsMini) ticketsMini.textContent = tickets;
  setTeleportButton(tickets);
});

socket.on('ticket:granted', ({ tickets }) => {
  ticketsCount.textContent = tickets;
  setTeleportButton(tickets);
  if (ticketsMini) ticketsMini.textContent = tickets;
});

socket.on('xp:gained', ({ streak, xp, xpToNextLevel, level, totalXpEarned } = {}) => {
  window.sfx?.xp();
  // Endstand kommt direkt im Payload (kein fetch → keine Race Condition)
  const pct = xpToNextLevel > 0 ? (xp / xpToNextLevel * 100).toFixed(1) : 100;
  xpFill.style.width = pct + '%';
  xpNumbers.textContent = `${xp} / ${xpToNextLevel} XP`;
  levelNum.textContent = level;
  statTotalXp.textContent = totalXpEarned;
});

socket.on('level:choiceMade', ({ newOwnedUpgrades }) => {
  renderUpgrades(newOwnedUpgrades);
});

socket.on('gameover:choiceMade', ({ remainingUpgrades }) => {
  renderUpgrades(remainingUpgrades);
});

socket.on('run:reset', () => {
  stopShrineDisplay();
  levelupModal.classList.remove('active');
  gameoverModal.classList.remove('active');
  window.sfx?.runReset();
});

// ── T4: Lautstärke + Mute (Steuerfenster lokal, Overlay per Server) ──
(function initAudioControls() {
  const btn = document.getElementById('btn-audio');
  const pop = document.getElementById('audio-pop');
  if (!btn || !pop) return;
  let audioCfg = null;

  function render() {
    if (!audioCfg) return;
    pop.querySelectorAll('.audio-row').forEach(row => {
      const cfg = audioCfg[row.dataset.target];
      if (!cfg) return;
      const pct = Math.round(cfg.volume * 100);
      const slider = row.querySelector('.audio-vol');
      if (document.activeElement !== slider) slider.value = pct;
      row.querySelector('.audio-val').textContent = cfg.muted ? 'aus' : pct + '%';
      row.querySelector('.audio-mute').textContent = cfg.muted || pct === 0 ? '🔇' : '🔊';
      row.classList.toggle('muted', cfg.muted);
    });
    const ui = audioCfg.ui, ov = audioCfg.overlay;
    btn.textContent = (ui.muted || ui.volume === 0) && (ov.muted || ov.volume === 0) ? '🔇' : '🔊';
  }

  function send(target, update) {
    fetch(`/api/audio/${target}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(update)
    }).catch(() => {});
  }

  socket.on('audio:settings', (cfg) => {
    audioCfg = cfg;
    window.sfx?.apply(cfg.ui);
    render();
  });

  btn.addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; });
  document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) pop.hidden = true; });

  pop.querySelectorAll('.audio-row').forEach(row => {
    const target = row.dataset.target;
    const slider = row.querySelector('.audio-vol');
    let t = null;
    slider.addEventListener('input', () => {
      const volume = slider.value / 100;
      if (audioCfg) { audioCfg[target].volume = volume; audioCfg[target].muted = false; render(); }
      if (target === 'ui') window.sfx?.apply({ volume, muted: false });
      clearTimeout(t);
      t = setTimeout(() => send(target, { volume, muted: false }), 120);
    });
    slider.addEventListener('change', () => { if (target === 'ui') window.sfx?.xp(); });
    row.querySelector('.audio-mute').addEventListener('click', () => {
      const muted = !(audioCfg && audioCfg[target].muted);
      send(target, { muted });
    });
  });
})();
