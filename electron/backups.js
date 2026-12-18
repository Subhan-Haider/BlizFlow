const { ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

module.exports = function registerBackups(directory, trusted) {
  const backups = path.join(directory, 'Backups');
  ipcMain.handle('backup-folder', async event => {
    if (!trusted(event)) return;
    await fs.promises.mkdir(backups, { recursive: true });
    return require('electron').shell.openPath(backups);
  });
  let queue = Promise.resolve();
  ipcMain.handle('snapshot', (event, data) => {
    if (!trusted(event) || typeof data !== 'string' || data.length > 6000000) throw Error('Invalid backup');
    const dest = path.join(backups, 'before-change-' + new Date().getDay() + '.json');
    const job = queue.then(async () => {
      await fs.promises.mkdir(backups, { recursive: true });
      await fs.promises.writeFile(dest + '.tmp', data);
      await fs.promises.rename(dest + '.tmp', dest);
    });
    queue = job.catch(() => {});
    return job;
  });
}
