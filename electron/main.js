const { app, BrowserWindow, Menu, ipcMain, session, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const local = pathToFileURL(path.join(__dirname, 'workspace.html')).href;
const origin = 'https://bizflow.subhanh.com';
const preference = path.join(app.getPath('userData'), 'mode.txt');
let win;

function openMode(mode) {
  if (!['choose', 'online', 'offline'].includes(mode)) return;
  const previous = win;
  const online = mode === 'online';
  const target = new BrowserWindow({
    width: 1280, height: 840, minWidth: 850, minHeight: 600,
    title: 'BizFlow', backgroundColor: '#f6f8fa',
    webPreferences: {
      partition: online ? 'persist:cloud' : 'persist:local',
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      ...(online ? {} : { preload: path.join(__dirname, 'preload.js') })
    }
  });
  win = target;
  previous?.destroy();
  target.on('closed', () => { if (win === target) win = null; });
  const contents = target.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    if (!online || new URL(url).origin !== origin) event.preventDefault();
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Workspace', submenu: [
      { label: 'Offline on this computer', type: 'radio', checked: mode === 'offline', click: () => switchMode('offline') },
      { label: 'Online at BizFlow', type: 'radio', checked: online, click: () => switchMode('online') },
      { type: 'separator' }, { label: 'Choose at startup', click: () => switchMode('choose') },
      { role: 'quit' }
    ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] }
  ]));
  if (online) {
    target.loadURL(origin).catch(() => {
      if (target !== win) return;
      dialog.showMessageBoxSync(target, { message: 'BizFlow could not connect. Retry online or open your separate offline workspace.' });
      openMode('choose');
    });
  } else {
    target.loadURL(local + '#' + mode);
  }
}

function switchMode(mode) {
  if (win && !win.webContents.getURL().endsWith('#choose') &&
      dialog.showMessageBoxSync(win, {
        message: 'Switch workspaces?', detail: 'Unsaved edits will be lost. Local and online records stay separate.',
        buttons: ['Cancel', 'Switch'], defaultId: 0, cancelId: 0
      }) !== 1) return;
  if (!['choose','offline','online'].includes(mode)) return;
  fs.writeFileSync(preference, mode);
  openMode(mode);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { win?.restore(); win?.focus(); });
  app.whenReady().then(() => {
    session.fromPartition('persist:local').webRequest.onBeforeRequest((details, callback) => {
      callback({ cancel: !/^(file|blob|data):/.test(details.url) });
    });
    require('./backups')(app.getPath('userData'), event =>
      event.sender === win?.webContents && event.senderFrame?.url === local + '#offline');
    ipcMain.on('mode', (event, mode) => {
      if (event.sender === win?.webContents && event.senderFrame?.url.split('#')[0] === local) switchMode(mode);
    });
    let mode = 'choose';
    try { mode = fs.readFileSync(preference, 'utf8'); } catch {}
    openMode(['offline','online'].includes(mode) ? mode : 'choose');
    app.on('activate', () => { if (!win) openMode('choose'); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
