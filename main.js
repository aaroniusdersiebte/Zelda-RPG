const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { startServer } = require('./src/server');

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

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
