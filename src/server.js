const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const gameState = require('./gameState');
const conquest = require('./conquest');
const history = require('./history');
const actionLog = require('./actionLog');
const settings = require('./settings');
const { UPGRADES } = require('./upgrades');

function startServer(port) {
  return new Promise((resolve) => {
    const app = express();
    const httpServer = http.createServer(app);
    const io = new Server(httpServer, { cors: { origin: '*' } });

    app.use(express.json());

    // Static file serving
    app.get('/', (req, res) => res.redirect('/overlay'));
    app.get('/ui', (req, res) => res.sendFile(path.join(__dirname, '..', 'ui', 'index.html')));
    app.get('/overlay', (req, res) => res.sendFile(path.join(__dirname, '..', 'overlay', 'index.html')));
    app.use('/ui', express.static(path.join(__dirname, '..', 'ui')));
    app.use('/overlay', express.static(path.join(__dirname, '..', 'overlay')));
    app.use('/shared', express.static(path.join(__dirname, '..', 'shared')));

    // Wire socket.io emitter to gameState
    // U6: jedes Event zusätzlich in den Aktions-Verlauf (mit aktuellen Zählern fürs UI)
    gameState.setEmitter((event, data) => {
      io.emit(event, data);
      const entry = actionLog.observe(event, data);
      if (entry) {
        const s = gameState.getPublicState();
        io.emit('log:entry', {
          entry,
          stats: {
            chestsOpened: s.chestsOpened, krogsFound: s.krogsFound, questsCompleted: s.questsCompleted,
            cookSuccesses: s.cookSuccesses, shrinesCompleted: s.shrinesCompleted, shrineActive: s.shrineActive,
            teleportTickets: s.teleportTickets
          }
        });
      }
    });

    // Load persisted state
    gameState.loadSavedState();

    // Socket.io: send full state on connect
    io.on('connection', (socket) => {
      socket.emit('state:full', gameState.getPublicState());
      socket.emit('log:full', actionLog.list());
      socket.emit('audio:settings', settings.getAudio());
      const summary = gameState.getSummaryShown();
      if (summary) socket.emit('run:summary', { ...summary, quiet: true });
    });

    // --- API Routes ---

    app.post('/api/kill/:tier', (req, res) => {
      const result = gameState.recordKill(req.params.tier);
      if (!result) return res.status(400).json({ error: 'Invalid tier' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/chest/:type', (req, res) => {
      const result = gameState.recordChest(req.params.type);
      if (!result) return res.status(400).json({ error: 'Invalid type' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/krog', (req, res) => {
      const result = gameState.recordKrog();
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/quest', (req, res) => {
      const result = gameState.recordQuest();
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/cook', (req, res) => {
      const result = gameState.recordCook();
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/shrine/start', (req, res) => {
      const result = gameState.startShrine();
      if (!result) return res.status(400).json({ error: 'Shrine already active' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/shrine/end', (req, res) => {
      const result = gameState.endShrine();
      if (!result) return res.status(400).json({ error: 'No shrine active' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/teleport', (req, res) => {
      const result = gameState.useTicket();
      if (!result) return res.status(400).json({ error: 'No tickets left' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/gameover', (req, res) => {
      const result = gameState.triggerGameOver();
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/levelup/choose/:upgradeId', (req, res) => {
      const result = gameState.chooseLevelUpUpgrade(req.params.upgradeId);
      if (!result) return res.status(400).json({ error: 'Invalid upgrade choice' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/gameover/choose/:upgradeId', (req, res) => {
      const result = gameState.chooseGameOverRemoval(req.params.upgradeId);
      if (!result) return res.status(400).json({ error: 'Invalid upgrade choice' });
      res.json({ ...result, state: gameState.getPublicState() });
    });

    app.post('/api/run/reset', (req, res) => {
      gameState.resetRun();
      res.json({ state: gameState.getPublicState() });
    });

    // F1: Endscreen ein-/ausblenden, F2: Historie
    app.post('/api/summary/toggle', (req, res) => {
      res.json(gameState.toggleSummary());
    });

    app.post('/api/summary/hide', (req, res) => {
      gameState.hideSummary();
      res.json({ shown: false });
    });

    app.get('/api/history', (req, res) => {
      res.json(history.getHistory());
    });

    // U6: Aktions-Verlauf
    // T4: Lautstärke/Mute getrennt für Steuerfenster (ui) und Overlay
    app.get('/api/audio', (req, res) => res.json(settings.getAudio()));
    app.post('/api/audio/:target', (req, res) => {
      const audio = settings.setAudio(req.params.target, req.body || {});
      if (!audio) return res.status(400).json({ error: 'Invalid target or value' });
      io.emit('audio:settings', audio);
      res.json(audio);
    });

    app.get('/api/log', (req, res) => {
      res.json(actionLog.list());
    });

    // U3: Upgrade-Katalog (eine Quelle: upgrades.js), Stufen flach aufgelöst
    app.get('/api/upgrades', (req, res) => {
      const list = [];
      for (const u of UPGRADES) {
        if (u.type === 'tiered') {
          u.tiers.forEach(t => list.push({
            id: t.id, group: u.id, name: `${u.name} ${t.tier}`, icon: u.icon,
            description: t.description, type: 'tiered', tier: t.tier, requires: t.requires
          }));
        } else {
          list.push({ id: u.id, group: u.id, name: u.name, icon: u.icon, description: u.description, type: u.type });
        }
      }
      res.json(list);
    });

    app.get('/api/state', (req, res) => {
      res.json(gameState.getPublicState());
    });

    // --- Conquest: Region Definitions ---

    app.get('/api/regions', (req, res) => {
      res.json({ regions: conquest.getRegions(), shrines: conquest.getShrines(), towers: conquest.getTowers() });
    });

    app.post('/api/regions', (req, res) => {
      const { name, centerX, centerZ } = req.body;
      if (!name || centerX === undefined || centerZ === undefined)
        return res.status(400).json({ error: 'name, centerX, centerZ required' });
      const region = conquest.createRegion(name, Number(centerX), Number(centerZ));
      res.json({ region, conquestState: conquest.getState() });
    });

    app.put('/api/regions/:id', (req, res) => {
      const region = conquest.updateRegion(req.params.id, req.body);
      if (!region) return res.status(404).json({ error: 'Region not found' });
      res.json({ region });
    });

    app.delete('/api/regions/:id', (req, res) => {
      conquest.deleteRegion(req.params.id);
      res.json({ ok: true });
    });

    // --- Conquest: Run Actions ---

    app.post('/api/conquest/activate/:id', (req, res) => {
      const state = conquest.activateRegion(req.params.id);
      if (!state) return res.status(404).json({ error: 'Region not found' });
      res.json({ conquestState: conquest.getState() });
    });

    app.post('/api/conquest/deactivate', (req, res) => {
      conquest.deactivateRegion();
      res.json({ conquestState: conquest.getState() });
    });

    app.post('/api/conquest/shrine/:shrineId', (req, res) => {
      const result = conquest.completeShrineDirect(req.params.shrineId);
      if (!result) return res.status(400).json({ error: 'Shrine not completable (not in active region or already done)' });
      res.json({ result, conquestState: conquest.getState() });
    });

    app.post('/api/conquest/tower', (req, res) => {
      const result = conquest.completeTower();
      if (!result) return res.status(400).json({ error: 'Tower not completable' });
      res.json({ result, conquestState: conquest.getState() });
    });

    httpServer.listen(port, () => {
      console.log(`Zelda RPG Tracker running on http://localhost:${port}`);
      resolve();
    });
  });
}

module.exports = { startServer };
