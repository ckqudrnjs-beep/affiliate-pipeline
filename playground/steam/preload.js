// 게임 페이지에 노출하는 최소 다리(window.SkyHost). Node 는 페이지에 열지 않는다.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('SkyHost', {
  desktop: true,
  saves: () => ipcRenderer.sendSync('save:all'),
  put: (k, v) => ipcRenderer.send('save:put', k, v),
  ach: id => ipcRenderer.invoke('ach', id),
  fullscreen: on => ipcRenderer.invoke('fs', on),
  quit: () => ipcRenderer.send('quit'),
});
