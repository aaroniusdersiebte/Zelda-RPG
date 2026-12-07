# Ideen-Liste Zelda RPG Tracker (angelegt 07.12.2026)


Aufbau: **1. Offen** (ausführlich) → **2. Abgelehnt** (Kurzform) → **3. Erledigt** (Kurzform).
IDs bleiben stabil, damit Commits darauf verweisen können. **⚠️ in der Zeile** = offene Entscheidung → vor dem Umsetzen Rückfrage (ebenso bei Aufwand L).
Ziel dieser Runde: **stream-fest + schön** für den nächsten Stream. Empfohlene Reihenfolge: erst 1.1 + 1.2 (darf live nicht kaputtgehen), dann 1.3/1.4 (Optik), Rest optional.


---


## 1. Offen


### 1.1 Bugs (vor dem Stream fixen)
| # | Thema | Kern | Aufw. |
|---|---|---|---|


### 1.2 Stream-Sicherheit (darf live nicht passieren)
| # | Thema | Kern | Aufw. |
|---|---|---|---|
| S1 | **Undo** | Fehlklick auf Stream Deck (falscher Kill-Tier, doppelt gedrückt) ist aktuell nicht rückgängig zu machen. → `POST /api/undo`: State-Snapshot-Stack (letzte 20 Aktionen) inkl. Conquest; Undo-Button im UI + Overlay-Float „↶ rückgängig" | M |
| S2 | Atomares Speichern + Backup | `persistence.save` schreibt direkt per `fs.writeFile`; Absturz mitten im Schreiben → kaputtes `run.json` → `load()` liefert `null` → **stiller Neustart, Run weg**. → in `run.json.tmp` schreiben + `rename`, vorher `run.json.bak` rotieren; bei Parse-Fehler Backup laden und warnen | S |
| S3 | Save beim Beenden flushen | 300 ms Debounce → letzte Aktion vor dem Schließen geht verloren. → `flush()` exportieren, in `app.on('before-quit')` synchron schreiben | S |
| S4 | Port belegt | Läuft die App schon (oder etwas anderes auf 3000), crasht `httpServer.listen` ohne Meldung. → `EADDRINUSE` abfangen, Dialog zeigen; zusätzlich `app.requestSingleInstanceLock()` | S |
| S5 | Doppelklick-Schutz | Level-Up-/Game-Over-Karten können mehrfach geklickt werden (mehrere POSTs). → Karten nach erstem Klick sperren; Server-seitig ist es schon idempotent, UI-Animation aber nicht | S |
| S6 | Reset-Bestätigung schöner | `confirm()` im Electron-Fenster ist ein nativer Windows-Dialog (Optik-Bruch, im Capture sichtbar). → eigenes Modal im Gold/Dunkel-Stil, „RESET" zum Bestätigen 1 s gedrückt halten | S |
| S7 | Verbindungsanzeige im Overlay | Wenn der Server weg ist, steht das Overlay einfach still. → bei `disconnect` dezent ausgrauen, bei `connect` vollen State neu laden (passiert schon via `state:full`) | S |
| S8 | Pre-Stream-Check | Kleine Checkliste/Testknopf im UI: Overlay verbunden? (Socket-Clients zählen), Sound an?, aktives Gebiet gesetzt?, Run-Stand plausibel → 1 Klick vor dem Livegehen | S–M |


### 1.3 Overlay – Optik (das sehen die Zuschauer)
| # | Thema | Kern | Aufw. |
|---|---|---|---|


### 1.4 Steuerfenster (UI) – Optik & Bedienung
| # | Thema | Kern | Aufw. |
|---|---|---|---|


### 1.5 Technik / Aufräumen
| # | Thema | Kern | Aufw. |
|---|---|---|---|


### 1.6 Für später (nach dem Stream)
| # | Thema | Kern | Aufw. |
|---|---|---|---|
| F3 | ⚠️ Chat-Interaktion | Twitch-Chat stimmt bei Level-Up über die 3 Karten ab (oder Kanalpunkte = Bonus-Challenge) | L |


---


## 2. Abgelehnt (❌ „will ich nicht")

_(noch nichts)_


---


## 3. Erledigt (Kurzform)

- **Runde 1** (07.12.): B1 Conquest-XP fehlt oft (07.12.): Conquest-XP über Callback `conquest.setOnConquered` → `gameState.addXpRaw` in `checkConquered`; Route-Sonderfall + `awardConquestXp` entfernt. B2 Kill-Zähler zählt falsch (07.12.): `streak:update` trägt `totalKills`, UI rendert daraus; überflüssiges `streak:update` beim Streak-Ablauf entfernt (nur noch `streak:reset`). B3 Doppelte Socket-Events (07.12.): Doppelte `io.emit` der Conquest-Events aus `server.js` entfernt; Emits nur noch in `conquest.js`. B4 Neues Gebiet ohne Challenges im UI (07.12.): `conquest:regionCreated` sendet `{ region, runState }`; `map.js` übernimmt runState, aktualisiert Panel, kein Doppel-Push mehr. B5 Game Over lässt Streak laufen (07.12.): `triggerGameOver` beendet Streak + Timer und emittiert `streak:reset` (reason gameover, UI ohne Extra-Sound). B6 XP-Bar-Race (07.12.): `addXp`/`addXpRaw` zu `gainXp` vereint: Level-Ups zuerst, dann ein `xp:gained` mit xp/xpToNextLevel/level/totalXpEarned; fetches in UI + Overlay (auch bei gameover:start) entfernt. B7 Schrein-Warnung passt nicht zur Bonuslogik (07.12.): `SHRINE_BONUS_TIME_LIMIT` per State/`shrine:start` an Clients; Warnung ab 75 %, danach Zustand `nobonus` (grau, UI „Kein Bonus mehr“). B8 Kein Fenster-Schließen (07.12.): Minimieren/Maximieren/Schließen in `#titlebar`, IPC über neues `preload.js` (contextBridge `windowControls`) + `ipcMain` in `main.js`. D1 Overlay-Maße klären (07.12.): Overlay auf 1920×1080 transparent festgelegt, HUD oben, skalierbar über CSS-Variable `--hud-scale` (overlay/overlay.css, index.html). D2 Eigene Schrift (07.12.): Cinzel + Inter lokal als @font-face in ui/assets/fonts/fonts.css (OFL), tabular-nums für Zähler; in Overlay und UI eingebunden. D3 Level-Up-Moment für Zuschauer (07.12.): Level-Up-Karten groß im Overlay mit Flip-Animation, gewählte Karte leuchtet, Rest zerfällt (overlay/overlay.js/.css). D4 Game-Over-Moment (07.12.): Game-Over-Moment: roter Vignette-Flash, „GAME OVER“-Schriftzug, verlorene Fähigkeit mit Shatter-Animation. D5 Conquest im Overlay (07.12.): Conquest-Widget im HUD (Schreine/Kills/Turm/Koroks) + großes Banner „GEBIET EROBERT +XP“ bei `conquest:regionConquered`. D6 Emojis ersetzen (07.12.): Einheitliches SVG-Icon-Set in overlay/icons.js ersetzt alle Emojis im Overlay. D7 XP-Bar aufwerten (07.12.): Segmentierte XP-Bar mit verzögertem Ghost-Balken, Partikeln am Füllende und Level-Up-Burst (voll → Burst → leer). D8 Streak-Tiers sichtbar machen (07.12.): Streak-Tier-Banner (Label + Multiplikator) mit Shake bei Tier-Wechsel, Flammenfarbe pro Tier. D9 Ein- und Ausblenden (07.12.): Einheitliche Ein-/Ausblend-Animation (Slide + Fade, 250 ms) für alle Overlay-Sektionen. D10 Run-Timer (07.12.): Run-Timer aus `startedAt` klein im HUD. F1 Run-Zusammenfassung (07.12.): Endscreen im Overlay (#summary): Level, Kills pro Tier, beste Streak, Schreine, eroberte Gebiete, Laufzeit, Gesamt-XP. Kommt automatisch bei RESET RUN und per UI-Button „ENDSCREEN“ (POST /api/summary/toggle), bleibt bis zum Ausblenden; nach Reconnect wieder sichtbar. F2 Run-Historie (07.12.): src/history.js: Reset archiviert den Run in data/history.json (atomar, leere Runs nicht); Bestwerte für Level, Kills, Streak, Schreine, Gebiete → „Neuer Rekord!“-Badges im Endscreen (ab 2. Run); GET /api/history. F4 Beste Streak tracken (07.12.): bestStreak in gameState (persistiert, in streak:update/state:full), Anzeige im UI-Stats-Panel und im Endscreen. U1 Steuer-Buttons im UI (07.12.): Button-Leiste `#action-bar` im Tracker-Tab (Kills, Truhe/Schatztruhe, Korok, Quest, Kochen, Schrein-Toggle, Teleport mit Zähler); Game Over nur per 1 s Halten (ui/index.html, renderer.js, styles.css). U2 Globale Hotkeys (07.12.): Electron `globalShortcut` in main.js: Strg+Num1–5 Kill-Tiers, Num6 Korok, Num7 Truhe, Num8 Schrein Start/Ende, Num9 Teleport; ruft gameState direkt, unregister bei will-quit. U3 Ein Upgrade-Katalog (07.12.): `GET /api/upgrades` liefert Katalog aus upgrades.js (Stufen flach); `UPGRADE_DISPLAY`-Kopie aus renderer.js entfernt. U4 Leerer Zustand / Layout (07.12.): Upgrades-Panel zeigt kompletten Katalog, gesperrte ausgegraut/gestrichelt, Zähler „x / n", Einblend-Animation nur für neue; Inline-Styles nach styles.css (`.panel-title`). U5 Karte: Hover & Zoom (07.12.): map.js: Mausrad-Zoom (1–6×, um Cursor), Ziehen, Doppelklick = Reset, Hover-Tooltip (Name + Status) für Gebiete/Schreine/Türme, eroberte/aktive Gebiete als farbiger Verlauf gefüllt. U6 Log / Verlauf (07.12.): Neues src/actionLog.js (Ringpuffer 20, aus Socket-Events abgeleitet), `log:full`/`log:entry` + `GET /api/log`; Verlauf-Panel mit Zeit/XP/Multiplikator; Entry trägt Zähler → Stats im UI jetzt live. T1 Zeilenenden (07.12.): .gitattributes (* text=auto eol=lf, .bat/.cmd/.ps1 CRLF, Binärdateien); CRLF-Arbeitskopien (README, .gitignore, .übertragignore, regions.json) auf LF zurück – Index war bereits LF. T4 Doppelter Audio-Code (07.12.): shared/sounds.js (window.sfx, Overlay-Sounds + streakUp/streakReset/runReset, Master-Gain) ersetzt Overlay-Audio und ui/sounds.js. src/settings.js + GET/POST /api/audio/:target (ui|overlay) → Socket audio:settings, data/settings.json. Lautstärke-Popover im Titelbalken mit Regler + Mute getrennt für Steuerfenster und Overlay. T5 Doku angleichen (07.12.): README neu: Architektur inkl. 1920×1080-Overlay, Hotkeys, komplette API (Conquest, Truhe, Teleport, Endscreen, Audio), Datenstruktur, Tests. PROJECT_MAP.md und CLAUDE.md (beide nicht versioniert) angeglichen. T6 Mini-Tests (07.12.): test/gameState.test.js (node:test, `npm test`): XP-Kurve, Mehrfach-Level-Up, Streak-Tiers, Boss-Streak, Game Over/B5, Conquest-XP genau einmal/B1, Roll-Regeln; Persistenz/Historie/regions.json gestubbt, schreibt nichts nach data/. T2 Laufzeitdaten aus Git (07.12.): data/run.json aus Git entfernt (lokale Datei bleibt), data/run.json + history.json + settings.json in .gitignore; regions.json bleibt versioniert. T3 Doppelte Level-Up-Logik (07.12.): addXp/addXpRaw/gainXp in src/gameState.js zu einer Funktion applyXp(amount, source, useMultiplier) vereint; nur Kills nutzen den Streak-Multiplikator.
