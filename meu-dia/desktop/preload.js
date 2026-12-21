'use strict';
// Ponte segura entre o app web e o Electron. O app web só enxerga window.meuDiaDesktop.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('meuDiaDesktop', {
  platform: process.platform,
  showMain: () => ipcRenderer.send('main:show'),
  hideCapture: () => ipcRenderer.send('capture:hide'),
  onCaptureShown: (cb) => { ipcRenderer.on('capture:shown', () => cb()); },
});
