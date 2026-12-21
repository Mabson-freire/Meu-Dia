'use strict';
/* Meu Dia — aplicativo de Windows (Electron).
   Serve a pasta app/ pelo protocolo app://meudia/ (origem estável: o localStorage não se perde
   entre versões), com bandeja do sistema, captura rápida global e instância única. */
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, protocol, net, nativeImage, shell } = require('electron');
const { pathToFileURL } = require('url');

// Para testes: pasta de dados alternativa.
if (process.env.MEUDIA_USER_DATA) app.setPath('userData', process.env.MEUDIA_USER_DATA);

const APP_DIR = app.isPackaged ? path.join(process.resourcesPath, 'app-web') : path.join(__dirname, '..', 'app');
const ORIGIN = 'app://meudia';
const ICON = path.join(APP_DIR, 'icons', process.platform === 'win32' ? 'Meu-Dia.ico' : 'icon-512.png');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

let mainWin = null;
let capWin = null;
let tray = null;
let quitting = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showMain());
}

function appUrl(query) { return ORIGIN + '/index.html' + (query || ''); }

function createMain() {
  mainWin = new BrowserWindow({
    width: 1100, height: 820, minWidth: 420, minHeight: 520,
    title: 'Meu Dia', icon: ICON, show: false, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWin.setMenuBarVisibility(false);
  mainWin.loadURL(appUrl());
  mainWin.once('ready-to-show', () => mainWin.show());
  // Fechar manda para a bandeja; sair de verdade é pelo menu da bandeja.
  mainWin.on('close', (e) => { if (!quitting) { e.preventDefault(); mainWin.hide(); } });
  mainWin.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function createCapture() {
  capWin = new BrowserWindow({
    width: 680, height: 150, show: false, frame: false, resizable: false, alwaysOnTop: true,
    skipTaskbar: true, title: 'Captura rápida', icon: ICON, backgroundColor: '#1c212b',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  capWin.loadURL(appUrl('?capture=1'));
  capWin.on('blur', () => { if (capWin && capWin.isVisible()) capWin.hide(); });
  capWin.on('close', (e) => { if (!quitting) { e.preventDefault(); capWin.hide(); } });
}

function showMain() {
  if (!mainWin) return;
  if (mainWin.isMinimized()) mainWin.restore();
  mainWin.show();
  mainWin.focus();
}

function showCapture() {
  if (!capWin) return;
  capWin.center();
  capWin.show();
  capWin.focus();
  capWin.webContents.send('capture:shown');
}

function createTray() {
  const img = nativeImage.createFromPath(ICON);
  tray = new Tray(img.isEmpty() ? nativeImage.createEmpty() : img.resize({ width: 16, height: 16 }));
  tray.setToolTip('Meu Dia');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Meu Dia', click: showMain },
    { label: 'Captura rápida', click: showCapture },
    { type: 'separator' },
    { label: 'Sair', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showMain);
}

function registerShortcut() {
  // Ctrl+Espaço; se outro programa já usa, tenta Ctrl+Shift+Espaço.
  for (const accel of ['Control+Space', 'Control+Shift+Space']) {
    try { if (globalShortcut.register(accel, showCapture)) return accel; } catch (e) { /* tenta o próximo */ }
  }
  return null;
}

ipcMain.on('main:show', showMain);
ipcMain.on('capture:hide', () => { if (capWin) capWin.hide(); });
// Ganchos para os testes automáticos (não há atalho global em tela virtual).
app.on('meudia-capture', showCapture);

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep) || !fs.existsSync(file)) return new Response('Não encontrado', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createMain();
  createCapture();
  createTray();
  registerShortcut();
});

app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { /* continua na bandeja */ });
