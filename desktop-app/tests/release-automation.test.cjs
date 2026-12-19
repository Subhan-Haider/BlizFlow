const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { planRelease } = require('../scripts/release-plan.cjs')
const { verifyAssets } = require('../scripts/verify-release.cjs')
const { hashFile } = require('../scripts/stage-updates.cjs')

const main = { version: '2.3.0', repository: 'Subhan-Haider/BlizFlow', event: 'push', ref: 'refs/heads/main', tags: ['v2.2.0'] }
test('only new stable versions on official main or matching tags publish', () => {
  assert.equal(planRelease(main).publish, true)
  assert.equal(planRelease({ ...main, tags: ['v2.3.0'] }).publish, false)
  assert.equal(planRelease({ ...main, tags: ['v3.0.0'] }).publish, false)
  assert.equal(planRelease({ ...main, repository: 'someone/BlizFlow' }).publish, false)
  assert.equal(planRelease({ ...main, ref: 'refs/heads/feature/desktop-app' }).publish, false)
  assert.equal(planRelease({ ...main, event: 'pull_request' }).publish, false)
  assert.equal(planRelease({ ...main, ref: 'refs/tags/v2.3.0' }).publish, true)
  assert.throws(() => planRelease({ ...main, ref: 'refs/tags/v2.4.0' }))
  assert.throws(() => planRelease({ ...main, version: '2.3.0-beta' }))
})

test('remote release assets must match local sizes and checksums', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blizflow-release-test-'))
  try {
    fs.writeFileSync(path.join(dir, 'installer.exe'), 'test')
    const digest = hashFile(path.join(dir, 'installer.exe'), 'sha256', 'hex')
    fs.writeFileSync(path.join(dir, 'SHA256SUMS.txt'), digest + '  installer.exe\n')
    const assets = fs.readdirSync(dir).map(name => ({ name, state: 'uploaded', size: fs.statSync(path.join(dir, name)).size, digest: 'sha256:' + hashFile(path.join(dir, name), 'sha256', 'hex') }))
    assert.doesNotThrow(() => verifyAssets(dir, { assets }))
    assert.throws(() => verifyAssets(dir, { assets: assets.slice(1) }))
    assert.throws(() => verifyAssets(dir, { assets: assets.map(a => ({ ...a, digest: 'sha256:wrong' })) }))
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
})
