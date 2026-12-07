const { app, BrowserWindow, ipcMain, globalShortcut } = require('electron');
const path = require('path');
const { startServer } = require('./src/server');
const gameState = require('./src/gameState');

// U2: Globale Hotkeys (wirken auch, wenn das Spiel im Fokus ist). Game Over bewusst ohne Hotkey.
const HOTKEYS = {
  'CommandOrControl+num1': () => gameState.recordKill('klein'),
  'CommandOrControl+num2': () => gameState.recordKill('normal'),
  'CommandOrControl+num3': () => gameState.recordKill('stark'),
  'CommandOrControl+num4': () => gameState.recordKill('miniboss'),
  'CommandOrControl+num5': () => gameState.recordKill('boss'),
  'CommandOrControl+num6': () => gameState.recordKrog(),
  'CommandOrControl+num7': () => gameState.recordChest('normal'),
  'CommandOrControl+num8': () => (gameState.getPublicState().shrineActive ? gameState.endShrine() : gameState.startShrine()),
  'CommandOrControl+num9': () => gameState.useTicket()
};

function registerHotkeys() {
  const failed = [];
  for (const [accel, fn] of Object.entries(HOTKEYS)) {
    const ok = globalShortcut.register(accel, () => {
      try { fn(); } catch (err) { console.error(`Hotkey ${accel}:`, err); }
    });
    if (!ok) failed.push(accel);
  }
  if (failed.length) console.warn('Hotkeys belegt (von anderer App?):', failed.join(', '));
}

const PORT = process.env.PORT || 3000;
let mainWindow;

app.whenReady().then(async () => {
  await startServer(PORT);

  mainWindow = new BrowserWindow({
    width: 1920,
    height: 1080,
    backgroundColor: '#0d0d14',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hidden',
    frame: false
  });

  mainWindow.loadURL(`http://localhost:${PORT}/ui`);
  registerHotkeys();

  // Fenster-Buttons der frameless Titelleiste
  const win = (e) => BrowserWindow.fromWebContents(e.sender);
  ipcMain.on('window:minimize', (e) => win(e)?.minimize());
  ipcMain.on('window:toggleMaximize', (e) => {
    const w = win(e);
    if (!w) return;
    w.isMaximized() ? w.unmaximize() : w.maximize();
  });
  ipcMain.on('window:close', (e) => win(e)?.close());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = new BrowserWindow({ width: 1920, height: 1080 });
      mainWindow.loadURL(`http://localhost:${PORT}/ui`);
    }
  });
});

app.on('will-quit', () => globalShortcut.unregisterAll());

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
