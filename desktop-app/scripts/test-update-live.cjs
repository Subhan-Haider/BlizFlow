const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'blizflow-update-test-'))
try {
  const result = spawnSync(require('electron'), [path.join(__dirname, '../tests/update-live.cjs'), ...process.argv.slice(2)], {
    stdio: 'inherit', env: { ...process.env, BLIZFLOW_UPDATE_TEST_CACHE: cache }
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  fs.rmSync(cache, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
}
