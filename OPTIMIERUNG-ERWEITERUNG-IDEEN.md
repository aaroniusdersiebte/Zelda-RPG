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
| D1 | ⚠️ Overlay-Maße klären | Doku sagt 1920×120, `overlay.css` hat `body` 1280×200 und HUD 1240 px, `viewport` 1280. → auf echte OBS-Quellgröße festlegen (Empfehlung 1920 breit, transparent, HUD skaliert per CSS-Variable) | S |
| D2 | Eigene Schrift | Überall `Segoe UI` → wirkt wie Windows-Tool. → eine lokal gebündelte freie Fantasy-/Serifenschrift (z. B. Cinzel für Zahlen/Titel, Inter für Text) als `@font-face` aus `ui/assets/fonts` (offline-fest), `font-variant-numeric: tabular-nums` für alle Zähler | S |
| D3 | Level-Up-Moment für Zuschauer | Upgrade-Auswahl passiert nur im UI-Fenster; Zuschauer sehen nur eine pulsierende Zahl. → im Overlay die 3 Karten groß einblenden (Flip-Animation), gewählte Karte leuchtet auf, Rest zerfällt | M |
| D4 | Game-Over-Moment | Overlay zeigt nur leeren XP-Balken. → roter Vignette-Flash, „GAME OVER"-Schriftzug, verlorene Fähigkeit zerbricht (Shatter-Animation) | M |
| D5 | Conquest im Overlay | Conquest ist im Overlay unsichtbar. → kleines Widget „Eldin 3/5 ⛩ · 12/20 ⚔ · Turm ✓ · 1/3 🌿" + großes Banner „GEBIET EROBERT +500 XP" bei `conquest:regionConquered` | M |
| D6 | Emojis ersetzen | 🔥🎫⛩💀 und Upgrade-Emojis sehen je nach System anders aus (OBS-Chromium vs. Electron). → einheitliches SVG-Icon-Set im Stil von `ui/assets/shrine.svg` | M |
| D7 | XP-Bar aufwerten | Segmentierte Bar mit „Nachzieh"-Ghost-Balken (weißer Balken folgt verzögert, wie in Fighting-Games), Partikel am Füllende, Level-Up = Bar läuft voll + Burst + leert sich | S–M |
| D8 | Streak-Tiers sichtbar machen | Label (`COMBO`, `KILLING SPREE` …) und Multiplikator werden im Overlay nicht angezeigt. → bei Tier-Wechsel kurzes Banner „KILLING SPREE ×2" mit Shake; Flammenfarbe pro Tier | S |
| D9 | Ein- und Ausblenden | Abschnitte (Schrein, Streak) poppen hart. → einheitliche Ein-/Ausblend-Animation (Slide + Fade, 250 ms) für alle Sektionen | S |
| D10 | Run-Timer | Laufzeit des Runs (`startedAt` existiert bereits) klein im HUD → Spannung + Vergleich zwischen Runs | S |


### 1.4 Steuerfenster (UI) – Optik & Bedienung
| # | Thema | Kern | Aufw. |
|---|---|---|---|
| U1 | Steuer-Buttons im UI | Kills/Truhe/Korok/Quest/Kochen/Schrein/Teleport/Game Over gibt es nur per API (Stream Deck). → Button-Leiste im Tracker-Tab als Fallback, falls Stream Deck spinnt | S |
| U2 | Globale Hotkeys | Electron `globalShortcut` (z. B. Strg+Num1–5 = Kill-Tiers) → funktioniert auch, während das Spiel im Fokus ist | S |
| U3 | Ein Upgrade-Katalog | `UPGRADE_DISPLAY` in `renderer.js` ist eine Kopie von `upgrades.js` → driftet auseinander. → `GET /api/upgrades` liefert Katalog, UI rendert daraus | S |
| U4 | Leerer Zustand / Layout | Upgrades-Panel zeigt nur „Noch keine Upgrades"; Stats-Titel mit Inline-Styles. → Inline-Styles in `styles.css`, gesperrte Upgrades ausgegraut als Ziel-Übersicht anzeigen | S |
| U5 | Karte: Hover & Zoom | Canvas-Karte ohne Hover-Infos/Zoom. → Tooltip (Schreinname, Status), Mausrad-Zoom + Ziehen, eroberte Gebiete farbig gefüllt | M |
| U6 | Log / Verlauf | Letzte 10 Aktionen mit Zeit + XP als Liste (Basis für S1-Undo, hilft beim Kontrollieren live) | S |


### 1.5 Technik / Aufräumen
| # | Thema | Kern | Aufw. |
|---|---|---|---|
| T1 | Zeilenenden | `git status` zeigt `README.md`, `.gitignore`, `regions.json` komplett geändert (nur CRLF/LF). → `.gitattributes` mit `* text=auto eol=lf` und einmal normalisieren | S |
| T2 | Laufzeitdaten aus Git | `data/run.json` ist versioniert → jeder Stream erzeugt Diffs. → in `.gitignore`, `regions.json` behalten | S |
| T3 | Doppelte Level-Up-Logik | `addXp` und `addXpRaw` in `gameState.js` duplizieren die Level-Up-Schleife → eine Funktion `applyXp(amount, source, useMultiplier)` | S |
| T4 | Doppelter Audio-Code | Overlay hat eigene Ton-Engine, UI `sounds.js` eine zweite → gemeinsame Datei, gleiche Sounds; Lautstärke-Regler + Mute im UI | S |
| T5 | Doku angleichen | README/PROJECT_MAP widersprechen sich (1440×900 vs. 1920×1080, Overlay-Maße); Conquest-/Chest-API fehlt im README | S |
| T6 | Mini-Tests | Node-Skript für XP-/Level-Kurve, Streak-Tiers, Conquest-Eroberung (fängt B1/B5-Regressionen) | S–M |


### 1.6 Für später (nach dem Stream)
| # | Thema | Kern | Aufw. |
|---|---|---|---|
| F1 | Run-Zusammenfassung | Bei Reset/Stream-Ende Endscreen fürs Overlay: Level, Kills pro Tier, Schreine, eroberte Gebiete, Laufzeit, beste Streak | M |
| F2 | Run-Historie | Abgeschlossene Runs in `data/history.json` → Bestwerte („neuer Rekord!") | M |
| F3 | ⚠️ Chat-Interaktion | Twitch-Chat stimmt bei Level-Up über die 3 Karten ab (oder Kanalpunkte = Bonus-Challenge) | L |
| F4 | Beste Streak tracken | `bestStreak` im State, im Overlay/Endscreen anzeigen | S |


---


## 2. Abgelehnt (❌ „will ich nicht")

_(noch nichts)_


---


## 3. Erledigt (Kurzform)

- **Runde 1** (07.12.): B1 Conquest-XP fehlt oft (07.12.): Conquest-XP über Callback `conquest.setOnConquered` → `gameState.addXpRaw` in `checkConquered`; Route-Sonderfall + `awardConquestXp` entfernt. B2 Kill-Zähler zählt falsch (07.12.): `streak:update` trägt `totalKills`, UI rendert daraus; überflüssiges `streak:update` beim Streak-Ablauf entfernt (nur noch `streak:reset`). B3 Doppelte Socket-Events (07.12.): Doppelte `io.emit` der Conquest-Events aus `server.js` entfernt; Emits nur noch in `conquest.js`. B4 Neues Gebiet ohne Challenges im UI (07.12.): `conquest:regionCreated` sendet `{ region, runState }`; `map.js` übernimmt runState, aktualisiert Panel, kein Doppel-Push mehr. B5 Game Over lässt Streak laufen (07.12.): `triggerGameOver` beendet Streak + Timer und emittiert `streak:reset` (reason gameover, UI ohne Extra-Sound). B6 XP-Bar-Race (07.12.): `addXp`/`addXpRaw` zu `gainXp` vereint: Level-Ups zuerst, dann ein `xp:gained` mit xp/xpToNextLevel/level/totalXpEarned; fetches in UI + Overlay (auch bei gameover:start) entfernt. B7 Schrein-Warnung passt nicht zur Bonuslogik (07.12.): `SHRINE_BONUS_TIME_LIMIT` per State/`shrine:start` an Clients; Warnung ab 75 %, danach Zustand `nobonus` (grau, UI „Kein Bonus mehr“). B8 Kein Fenster-Schließen (07.12.): Minimieren/Maximieren/Schließen in `#titlebar`, IPC über neues `preload.js` (contextBridge `windowControls`) + `ipcMain` in `main.js`.
