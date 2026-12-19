const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { hashFile } = require('./stage-updates.cjs')
const { unixArtifacts } = require('./unix-artifacts.cjs')
const { version } = require('../package.json')

function checksumMap(dir) {
  const entries = new Map()
  for (const line of fs.readFileSync(path.join(dir, 'SHA256SUMS.txt'), 'utf8').split(/\r?\n/).filter(Boolean)) {
    const match = /^([a-f0-9]{64})  (.+)$/.exec(line)
    if (!match || entries.has(match[2])) throw Error('Invalid or duplicate checksum entry')
    entries.set(match[2], match[1])
  }
  return entries
}
function copyVerified(dir, output, name, sums) {
  if (!/^[A-Za-z0-9._-]+$/.test(name)) throw Error('Invalid asset name')
  const source = path.join(dir, name)
  if (!sums.has(name) || hashFile(source, 'sha256', 'hex') !== sums.get(name)) throw Error('Checksum mismatch: ' + name)
  const target = path.join(output, name)
  if (fs.existsSync(target)) {
    if (hashFile(target, 'sha256', 'hex') !== sums.get(name)) throw Error('Conflicting asset: ' + name)
  } else fs.copyFileSync(source, target)
}
if (require.main === module) {
  const [input, output] = process.argv.slice(2)
  if (!input || !output || fs.existsSync(output)) throw Error('Supply an input directory and a new output directory')
  const targets = [
    ['windows', 'win32-x64', ['BlizFlow-Setup.exe', 'BlizFlow-Portable.exe', 'BlizFlow.msi']],
    ['linux', 'linux-x64', unixArtifacts(version, 'linux', 'x64')],
    ['mac-arm64', 'darwin-arm64', unixArtifacts(version, 'darwin', 'arm64')],
    ['mac-x64', 'darwin-x64', unixArtifacts(version, 'darwin', 'x64')]
  ]
  for (const [folder, platform] of targets) {
    if (!fs.existsSync(path.join(input, folder, `blizflow-update-${platform}.json`))) throw Error('Missing signed build: ' + folder)
  }
  execFileSync(process.execPath, [path.join(__dirname, 'assemble-updates.cjs'), input, output], { stdio: 'inherit' })
  for (const [folder, , names] of targets) {
    const dir = path.join(input, folder), sums = checksumMap(dir)
    for (const name of names) {
      copyVerified(dir, output, name, sums)
      if (sums.has(name + '.blockmap')) copyVerified(dir, output, name + '.blockmap', sums)
    }
  }
  const names = fs.readdirSync(output).filter(name => name !== 'SHA256SUMS.txt').sort()
  fs.writeFileSync(path.join(output, 'SHA256SUMS.txt'), names.map(name => hashFile(path.join(output, name), 'sha256', 'hex') + '  ' + name).join('\n') + '\n')
  console.log('Prepared ' + names.length + ' verified release assets')
}
module.exports = { checksumMap, copyVerified }
