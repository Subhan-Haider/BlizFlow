const test=require('node:test')
const assert=require('node:assert/strict')
const {unixArtifacts}=require('../scripts/unix-artifacts.cjs')

test('Unix artifact names match electron-builder architecture names',()=>{
 assert.deepEqual(unixArtifacts('2.2.0','linux','x64'),[
  'BlizFlow-2.2.0-linux-x86_64.AppImage','BlizFlow-2.2.0-linux-x64.tar.gz'
 ])
 assert.deepEqual(unixArtifacts('2.2.0','darwin','arm64'),[
  'BlizFlow-2.2.0-mac-arm64.dmg','BlizFlow-2.2.0-mac-arm64.zip'
 ])
 assert.equal(unixArtifacts('2.2.0','linux','arm64')[0],'BlizFlow-2.2.0-linux-arm64.AppImage')
 assert.throws(()=>unixArtifacts('2.2.0','win32','x64'))
})
