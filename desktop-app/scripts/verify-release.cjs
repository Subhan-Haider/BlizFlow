const fs = require('node:fs')
const path = require('node:path')
const { checksumMap } = require('./prepare-release.cjs')
const { hashFile } = require('./stage-updates.cjs')

function verifyAssets(dir, release) {
  const sums = checksumMap(dir)
  const names = fs.readdirSync(dir).sort()
  const assets = new Map((release.assets || []).map(asset => [asset.name, asset]))
  if (assets.size !== names.length) throw Error('Release asset count does not match')
  for (const name of names) {
    const asset = assets.get(name)
    if (!asset || asset.state !== 'uploaded' || asset.size !== fs.statSync(path.join(dir, name)).size) throw Error('Missing or incomplete asset: ' + name)
    const digest = name === 'SHA256SUMS.txt' ? hashFile(path.join(dir, name), 'sha256', 'hex') : sums.get(name)
    if (!digest || asset.digest !== 'sha256:' + digest) throw Error('Remote checksum mismatch: ' + name)
  }
}
if (require.main === module) {
  const [dir, json] = process.argv.slice(2)
  verifyAssets(dir, JSON.parse(fs.readFileSync(json, 'utf8')))
  console.log('All uploaded asset sizes and checksums verified')
}
module.exports = { verifyAssets }
