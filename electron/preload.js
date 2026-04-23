const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // Navigation
  navigate: (path) => ipcRenderer.send('navigate', path),
  onNavigate: (callback) => ipcRenderer.on('navigate', (event, path) => callback(path)),
  
  // File dialogs
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),
  
  // Notifications
  showNotification: (options) => ipcRenderer.invoke('show-notification', options),
  
  // System paths
  getPath: (name) => ipcRenderer.invoke('get-path', name),
  
  // External links
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  
  // Data export/import
  exportData: (callback) => ipcRenderer.on('export-data', () => callback()),
  importData: (callback) => ipcRenderer.on('import-data', (event, path) => callback(path)),
  
  // Auto-updater
  onUpdateAvailable: (callback) => ipcRenderer.on('update-available', (event, info) => callback(info)),
  onDownloadProgress: (callback) => ipcRenderer.on('download-progress', (event, progress) => callback(progress)),
  onUpdateDownloaded: (callback) => ipcRenderer.on('update-downloaded', (event, info) => callback(info)),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  
  // Platform info
  platform: process.platform,
  isWindows: process.platform === 'win32',
  isMac: process.platform === 'darwin',
  isLinux: process.platform === 'linux',
});

