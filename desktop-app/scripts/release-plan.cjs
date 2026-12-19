const { execFileSync } = require('node:child_process')

function parseVersion(value) {
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value || '')
  if (!match) return null
  const parts = match.slice(1).map(Number)
  return parts.every(Number.isSafeInteger) ? parts : null
}
function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i] ? 1 : -1
  return 0
}
function planRelease({ version, repository, event, ref, tags }) {
  const current = parseVersion(version)
  if (!current || version.startsWith('v')) throw Error('Desktop version must be a stable X.Y.Z version')
  const tag = 'v' + version
  if (repository !== 'Subhan-Haider/BlizFlow') return { publish: false, tag }
  if (event === 'push' && ref.startsWith('refs/tags/')) {
    if (ref !== 'refs/tags/' + tag) throw Error('Release tag must match desktop version')
    return { publish: true, tag }
  }
  if (!['push', 'workflow_dispatch'].includes(event) || ref !== 'refs/heads/main') return { publish: false, tag }
  const stable = tags.map(parseVersion).filter(Boolean)
  return { publish: !stable.some(previous => compare(previous, current) >= 0), tag }
}
if (require.main === module) {
  const fs = require('node:fs')
  const tags = execFileSync('git', ['tag', '--list', 'v*'], { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean)
  const result = planRelease({ version: require('../package.json').version, repository: process.env.GITHUB_REPOSITORY || '', event: process.env.GITHUB_EVENT_NAME || '', ref: process.env.GITHUB_REF || '', tags })
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `publish=${result.publish}\ntag=${result.tag}\n`)
  console.log(`Release ${result.tag}: ${result.publish ? 'enabled' : 'build only'}`)
}
module.exports = { parseVersion, compare, planRelease }
