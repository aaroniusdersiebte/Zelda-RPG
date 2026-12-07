# Zelda RPG Tracker

Ein leistungsstarker **Roguelike RPG Tracker** für Zelda-Streams, entwickelt mit **Electron**, **Express** und **Socket.io**. Dieses Tool ermöglicht es Streamern, ihren Fortschritt in Echtzeit zu verfolgen, XP zu sammeln, Level aufzusteigen und Upgrades zu wählen – alles im Zelda-Look (Cinzel/Inter, dunkles Design mit Gold-Akzenten).

## 🚀 Features

- **Echtzeit-Tracking:** Erfasse Kills (verschiedene Tiers), Truhen, Krogs, Quests und Kochen über eine API.
- **Roguelike-System:** Sammle XP, steige Level auf und wähle aus einem Pool von Upgrades.
- **OBS-Integration:** Ein spezialisiertes Overlay (`/overlay`) für die direkte Einbindung in OBS als Browserquelle.
- **Dynamisches UI:** Hauptsteuerungsfenster (`/ui`) mit dunklem Design (#0d0d14), Gold-Akzenten und flüssigen Animationen.
- **Persistenz:** Der aktuelle Run-Zustand wird automatisch in `data/run.json` gespeichert und überlebt Neustarts.
- **Schrein-Timer:** Automatisches Tracking von Schrein-Zeiten (Zeitbonus bis 6 Minuten).
- **Conquest:** Regionen auf der Hyrule-Karte erobern (Schreine, Kills, Turm, Koroks).
- **Endscreen & Historie:** Run-Zusammenfassung im Overlay, Rekorde über alle Runs.

## 🛠 Tech Stack

- **Frontend:** HTML5, Vanilla CSS, JavaScript (ES6+)
- **Backend:** Node.js, Express (API & Webserver)
- **Kommunikation:** Socket.io für Echtzeit-Updates zwischen Server, UI und Overlay
- **Desktop:** Electron für die native App-Erfahrung

## 📦 Installation & Start

### Voraussetzungen

- [Node.js](https://nodejs.org/) (LTS empfohlen)

### Schritte

1. Repository klonen oder herunterladen.
2. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
3. Die Anwendung starten:
   ```bash
   npm start
   ```

Für Entwicklungszwecke kann ein spezifischer Port genutzt werden:
```bash
npm run dev
```

## 📐 Architektur

- **`main.js`**: Electron-Einstieg. Startet den Express-Server (Port 3000), öffnet das Steuerfenster (1920×1080) und registriert die globalen Hotkeys.
- **`src/server.js`**: Express-API-Routen und Socket.io-Setup.
- **`src/gameState.js`**: "Single Source of Truth" für XP, Level, Kills, Streaks und Schreine.
- **`src/conquest.js`**: Conquest-System (Regionen, pro Run gerollte Challenges, Eroberung).
- **`src/history.js`**: Run-Historie und Bestwerte; Reset archiviert den Run und zeigt den Endscreen.
- **`src/actionLog.js`**: Aktions-Verlauf (letzte 20 Aktionen) fürs Steuerfenster.
- **`src/settings.js`**: Lautstärke/Mute für Steuerfenster und Overlay.
- **`shared/sounds.js`**: Gemeinsame Ton-Engine (Web Audio) für UI und Overlay.
- **`ui/`**: Steuerfenster für den Streamer (`http://localhost:3000/ui`), Tabs Tracker + Conquest Map.
- **`overlay/`**: OBS-Overlay (`http://localhost:3000/overlay`), **1920×1080 transparent**: HUD oben, Level-Up/Game-Over/Erobert/Endscreen mittig. HUD-Größe über CSS-Variable `--hud-scale`.

## ⌨️ Globale Hotkeys

Wirken auch, wenn das Spiel im Fokus ist: **Strg+Num1–5** Kill klein/normal/stark/miniboss/boss, **Num6** Korok, **Num7** Truhe, **Num8** Schrein Start/Ende, **Num9** Teleport. Game Over bewusst ohne Hotkey (im UI 1 s halten).

## 🔌 API Endpoints

Steuerung per HTTP (z. B. Stream Deck oder Skripte). Alle Aktionen sind `POST`.

**Tracker**
- `POST /api/kill/:tier` — `klein` | `normal` | `stark` | `miniboss` | `boss`
- `POST /api/chest/:type` — `normal` | `treasure`
- `POST /api/krog` · `/api/quest` · `/api/cook`
- `POST /api/shrine/start` · `/api/shrine/end`
- `POST /api/teleport` — Teleport-Ticket einlösen
- `POST /api/gameover`
- `POST /api/levelup/choose/:upgradeId` · `/api/gameover/choose/:upgradeId`
- `POST /api/run/reset` — Run archivieren, neu starten, Endscreen zeigen

**Conquest**
- `POST /api/conquest/activate/:id` · `/api/conquest/deactivate`
- `POST /api/conquest/shrine/:shrineId` · `/api/conquest/tower`
- `GET/POST /api/regions`, `PUT/DELETE /api/regions/:id`

**Endscreen, Daten, Audio**
- `POST /api/summary/toggle` · `/api/summary/hide`
- `GET /api/state` · `/api/history` · `/api/log` · `/api/upgrades`
- `GET /api/audio`, `POST /api/audio/:target` — `ui` | `overlay`, Body `{ "volume": 0..1, "muted": bool }`

## 📁 Datenstruktur

- `data/regions.json`: Conquest-Regionen (versioniert, überlebt Resets).
- `data/run.json`: aktueller Run (Laufzeitdaten, nicht in Git).
- `data/history.json`: abgeschlossene Runs + Bestwerte (nicht in Git).
- `data/settings.json`: Lautstärke/Mute (nicht in Git).
- `src/data/`: statische Definitionen für Schreine und Türme.

## 🧪 Tests

```bash
npm test
```
Mini-Tests (`test/`, node:test) für XP-/Level-Kurve, Streak-Tiers, Game Over und Conquest-Eroberung. Schreiben keine Dateien in `data/`.

---
*Entwickelt für eine immersive Zelda-Streaming-Experience.*
