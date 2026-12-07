// ===== Zelda RPG Tracker — gemeinsame Ton-Engine (T4) =====
// Eingebunden in Overlay (/overlay) und Steuerfenster (/ui) über /shared/sounds.js.
// Web Audio API, keine Dateien. Alle Töne laufen über einen Master-Gain → Lautstärke + Mute.
(function () {
  let ctx = null, master = null;
  let volume = 1, muted = false;

  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyGain();
    }
    return ctx;
  }
  function applyGain() {
    if (master) master.gain.value = muted ? 0 : volume;
  }
  const now = () => audio().currentTime;

  function tone(freq, t, dur, vol = 0.22, type = 'sine') {
    if (muted || volume <= 0) return;
    try {
      const c = audio(), osc = c.createOscillator(), g = c.createGain();
      osc.connect(g); g.connect(master);
      osc.type = type; osc.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t); osc.stop(t + dur + 0.01);
    } catch (e) {}
  }
  const play = (fn) => () => { if (!muted && volume > 0) fn(now()); };

  window.sfx = {
    xp:          play(t => tone(880, t, 0.10, 0.08)),
    levelUp:     play(t => [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => tone(f, t + i * 0.11, 0.30, 0.24))),
    gameOver:    play(t => { tone(440, t, 0.40, 0.30); tone(349.23, t + 0.38, 0.40, 0.30); tone(293.66, t + 0.74, 0.70, 0.30); tone(80, t + 0.74, 0.90, 0.14, 'sawtooth'); }),
    shrineStart: play(t => { tone(783.99, t, 0.24, 0.20); tone(1046.50, t + 0.18, 0.34, 0.20); }),
    shrineEnd:   play(t => { tone(523.25, t, 0.20, 0.22); tone(659.25, t + 0.13, 0.20, 0.22); tone(783.99, t + 0.26, 0.34, 0.22); }),
    teleport:    play(t => { tone(1200, t, 0.08, 0.15); tone(900, t + 0.07, 0.14, 0.12); }),
    conquered:   play(t => [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.13, i === 4 ? 0.8 : 0.3, 0.24, 'triangle'))),
    summary:     play(t => [392, 493.88, 587.33, 783.99].forEach((f, i) => tone(f, t + i * 0.16, i === 3 ? 1.0 : 0.35, 0.2, 'triangle'))),
    record:      play(t => [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, t + i * 0.08, 0.25, 0.14))),
    shatter:     play(t => { [1800, 1400, 2200, 1100].forEach((f, i) => tone(f, t + i * 0.03, 0.18, 0.08, 'square')); tone(90, t, 0.5, 0.2, 'sawtooth'); }),
    // Nur im Steuerfenster genutzt
    streakUp:    (streak = 1) => play(t => { const b = 440 + Math.min(streak * 12, 300); tone(b, t, 0.07, 0.10, 'square'); tone(b * 1.25, t + 0.07, 0.07, 0.08, 'square'); })(),
    streakReset: play(t => { tone(440, t, 0.08, 0.10, 'sawtooth'); tone(330, t + 0.07, 0.12, 0.08, 'sawtooth'); }),
    runReset:    play(t => [440, 330, 220].forEach((f, i) => tone(f, t + i * 0.10, 0.18, 0.18))),

    // Lautstärke 0..1, Mute
    setVolume(v) { volume = Math.max(0, Math.min(1, Number(v) || 0)); applyGain(); },
    setMuted(m) { muted = !!m; applyGain(); },
    apply(cfg) { if (!cfg) return; if ('volume' in cfg) this.setVolume(cfg.volume); if ('muted' in cfg) this.setMuted(cfg.muted); },
    get volume() { return volume; },
    get muted() { return muted; }
  };
})();
