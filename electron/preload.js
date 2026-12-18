const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  select: mode => ipcRenderer.send('mode', mode),
  snapshot: data => ipcRenderer.invoke('snapshot', data),
  folder: () => ipcRenderer.invoke('backup-folder')
});
