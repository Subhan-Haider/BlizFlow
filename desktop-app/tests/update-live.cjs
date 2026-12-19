// Run with Electron. This checks the real GitHub feed without installing anything.
const { app } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { fetchManifest } = require('../main/auto-updates.cjs')
const { verifyManifest } = require('../main/update-signature.cjs')

if (process.platform !== 'win32' || process.arch !== 'x64') {
  console.error('This live integration test requires Windows x64.')
  app.exit(1)
}
const cache = process.env.BLIZFLOW_UPDATE_TEST_CACHE
if (!cache || !fs.existsSync(cache)) throw Error('Run this test through npm run test:updates:live')
app.setPath('userData', cache)
app.getVersion = () => '0.0.0' // Test an older client without changing an installed app.

app.whenReady().then(async () => {
  try {
    const { autoUpdater } = require('electron-updater')
    autoUpdater.logger = null
    autoUpdater.forceDevUpdateConfig = true
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.disableDifferentialDownload = true
    Object.defineProperty(autoUpdater.app, 'baseCachePath', { value: cache })
    const config = path.join(cache, 'app-update.yml')
    fs.writeFileSync(config, 'provider: github\nowner: Subhan-Haider\nrepo: BlizFlow\n')
    autoUpdater.updateConfigPath = config
    const result = await autoUpdater.checkForUpdates()
    if (!result?.isUpdateAvailable) throw Error('GitHub did not return a newer stable version')
    const info = result.updateInfo
    const manifest = await fetchManifest(info.version, 'win32', 'x64')
    verifyManifest(manifest, fs.readFileSync(path.join(__dirname, '../main/update-public-key.pub')), info, 'win32', 'x64')
    console.log('Live feed and signed manifest verified:', info.version)
    if (process.argv.includes('--download')) {
      await autoUpdater.downloadUpdate()
      console.log('Installer downloaded and checksum verified in isolated cache. Installation was skipped.')
    }
    app.exit(0)
  } catch (error) {
    console.error('Live update test failed:', error.message)
    app.exit(1)
  }
})
