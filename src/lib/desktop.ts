/**
 * Desktop-specific utilities and integrations
 * Only available when running in Electron
 */

export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  navigate: (path: string) => void;
  onNavigate: (callback: (path: string) => void) => void;
  showSaveDialog: (options: any) => Promise<any>;
  showOpenDialog: (options: any) => Promise<any>;
  showMessageBox: (options: any) => Promise<any>;
  showNotification: (options: { title?: string; body: string }) => Promise<void>;
  getPath: (name: string) => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  exportData: (callback: () => void) => void;
  importData: (callback: (path: string) => void) => void;
  onUpdateAvailable: (callback: (info: any) => void) => void;
  onDownloadProgress: (callback: (progress: any) => void) => void;
  onUpdateDownloaded: (callback: (info: any) => void) => void;
  installUpdate: () => Promise<void>;
  platform: string;
  isWindows: boolean;
  isMac: boolean;
  isLinux: boolean;
  // Desktop-only features
  backupData: (data: any) => Promise<any>;
  restoreData: (filePath: string) => Promise<any>;
  listBackups: () => Promise<any>;
  printPDF: (pdfPath: string) => Promise<any>;
  saveLocalData: (key: string, data: any) => Promise<any>;
  loadLocalData: (key: string) => Promise<any>;
  deleteLocalData: (key: string) => Promise<any>;
  watchFile: (filePath: string) => Promise<any>;
  onFileChanged: (callback: (path: string) => void) => void;
  getDiskSpace: () => Promise<any>;
  openFile: (filePath: string) => Promise<any>;
  showInFolder: (filePath: string) => Promise<any>;
  exportInvoiceDesktop: (invoiceData: any, format: string) => Promise<any>;
  batchExport: (items: any[], format: string) => Promise<any>;
  // Additional desktop features
  readClipboard: () => Promise<string>;
  writeClipboard: (text: string) => Promise<any>;
  readClipboardImage: () => Promise<any>;
  getRecentFiles: () => Promise<any>;
  addRecentFile: (filePath: string, fileName: string, type?: string) => Promise<any>;
  clearRecentFiles: () => Promise<any>;
  enableAutoSave: (enabled: boolean, interval?: number) => Promise<any>;
  getAutoSaveSettings: () => Promise<any>;
  showCommandPalette: () => Promise<any>;
  onQuickAction: (callback: (action: string) => void) => void;
  notifyEvent: (options: any) => Promise<any>;
  generateInvoiceNumber: () => Promise<string>;
  quickNewInvoice: () => Promise<any>;
  quickNewClient: () => Promise<any>;
  captureScreen: () => Promise<any>;
  setFileAssociation: (extension: string, description: string) => Promise<any>;
  getAppStats: () => Promise<any>;
  getAppInfo: () => Promise<any>;
  getSystemInfo: () => Promise<any>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, content: string) => Promise<any>;
  fileExists: (filePath: string) => Promise<boolean>;
  readDirectory: (dirPath: string) => Promise<string[]>;
  writeLog: (level: string, message: string) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

/**
 * Check if running in Electron
 */
export const isElectron = (): boolean => {
  return typeof window !== 'undefined' && window.electronAPI !== undefined;
};

/**
 * Get Electron API
 */
export const getElectronAPI = (): ElectronAPI | null => {
  if (typeof window === 'undefined') return null;
  return window.electronAPI || null;
};

/**
 * Show native notification
 */
export const showNotification = async (title: string, body: string): Promise<void> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      await api.showNotification({ title, body });
      return;
    }
  }
  
  // Fallback to browser notification
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body });
  } else if ('Notification' in window && Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification(title, { body });
      }
    });
  }
};

/**
 * Save file using native dialog
 */
export const saveFile = async (content: string, defaultPath?: string, filters?: any[]): Promise<string | null> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      const result = await api.showSaveDialog({
        defaultPath,
        filters: filters || [
          { name: 'JSON Files', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });
      
      if (!result.canceled && result.filePath) {
        // In a real implementation, you'd use Node.js fs module via IPC
        // For now, we'll use the browser download API
        return result.filePath;
      }
    }
  }
  
  // Fallback to browser download
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultPath || 'export.json';
  a.click();
  URL.revokeObjectURL(url);
  
  return null;
};

/**
 * Open file using native dialog
 */
export const openFile = async (filters?: any[]): Promise<string | null> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      const result = await api.showOpenDialog({
        properties: ['openFile'],
        filters: filters || [
          { name: 'JSON Files', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      });
      
      if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
      }
    }
  }
  
  // Fallback to browser file input
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = filters?.[0]?.extensions?.map((ext: string) => `.${ext}`).join(',') || '*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve(event.target?.result as string);
        };
        reader.readAsText(file);
      } else {
        resolve(null);
      }
    };
    input.click();
  });
};

/**
 * Get app version
 */
export const getAppVersion = async (): Promise<string> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      return await api.getAppVersion();
    }
  }
  return '1.0.0';
};

/**
 * Open external URL
 */
export const openExternal = async (url: string): Promise<void> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      await api.openExternal(url);
      return;
    }
  }
  
  window.open(url, '_blank');
};

/**
 * Get platform info
 */
export const getPlatform = (): { platform: string; isWindows: boolean; isMac: boolean; isLinux: boolean } => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      return {
        platform: api.platform,
        isWindows: api.isWindows,
        isMac: api.isMac,
        isLinux: api.isLinux
      };
    }
  }
  
  // Browser fallback
  const userAgent = navigator.userAgent.toLowerCase();
  return {
    platform: navigator.platform.toLowerCase(),
    isWindows: userAgent.includes('win'),
    isMac: userAgent.includes('mac'),
    isLinux: userAgent.includes('linux')
  };
};

/**
 * Setup auto-updater listeners
 */
export const setupAutoUpdater = (callbacks: {
  onUpdateAvailable?: (info: any) => void;
  onDownloadProgress?: (progress: any) => void;
  onUpdateDownloaded?: (info: any) => void;
}): void => {
  if (!isElectron()) return;
  
  const api = getElectronAPI();
  if (!api) return;
  
  if (callbacks.onUpdateAvailable) {
    api.onUpdateAvailable(callbacks.onUpdateAvailable);
  }
  
  if (callbacks.onDownloadProgress) {
    api.onDownloadProgress(callbacks.onDownloadProgress);
  }
  
  if (callbacks.onUpdateDownloaded) {
    api.onUpdateDownloaded(callbacks.onUpdateDownloaded);
  }
};

/**
 * Install update
 */
export const installUpdate = async (): Promise<void> => {
  if (isElectron()) {
    const api = getElectronAPI();
    if (api) {
      await api.installUpdate();
    }
  }
};

