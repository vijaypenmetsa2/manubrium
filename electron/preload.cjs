const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('manubrium', {
  isElectron: true,
  platform: process.platform,
  setPlaying: (on) => ipcRenderer.send('playing', !!on),
  setFullscreen: (on) => ipcRenderer.send('set-fullscreen', !!on),
  cacheStats: () => ipcRenderer.invoke('cache-stats'),
  clearCache: () => ipcRenderer.send('cache-clear'),
  watchCursor: (on) => ipcRenderer.send('watch-cursor', !!on),
  onCursorMove: (cb) => {
    const h = () => cb();
    ipcRenderer.on('cursor-moved', h);
    return () => ipcRenderer.removeListener('cursor-moved', h);
  },
  uninstallInfo: () => ipcRenderer.invoke('uninstall-info'),
  uninstall: () => ipcRenderer.invoke('uninstall'),
  isFullscreen: () => ipcRenderer.invoke('is-fullscreen'),
  onFullscreen: (cb) => {
    const h = (_e, v) => cb(v);
    ipcRenderer.on('fullscreen', h);
    return () => ipcRenderer.removeListener('fullscreen', h);
  },
});
