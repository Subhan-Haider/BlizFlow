const test=require('node:test')
const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const {safeName,verifyManifest}=require('../main/update-signature.cjs')

test('signed update metadata rejects altered artifacts, wrong devices and unsafe names',()=>{
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519')
 const info={version:'2.3.0',files:[{url:'BlizFlow-Setup.exe',sha512:'digest'}]}
 const payload=Buffer.from(JSON.stringify({version:info.version,platform:'win32',arch:'x64',files:[{name:'BlizFlow-Setup.exe',sha512:'digest'}]}))
 const signed={payload:payload.toString('base64'),signature:crypto.sign(null,payload,privateKey).toString('base64')}
 assert.equal(verifyManifest(signed,publicKey,info,'win32','x64'),true)
 assert.throws(()=>verifyManifest(signed,publicKey,{...info,files:[{url:'BlizFlow-Setup.exe',sha512:'changed'}]},'win32','x64'))
 assert.throws(()=>verifyManifest(signed,publicKey,info,'linux','x64'))
 assert.throws(()=>verifyManifest({...signed,payload:Buffer.from('changed').toString('base64')},publicKey,info,'win32','x64'))
 assert.throws(()=>verifyManifest(signed,publicKey,{...info,packages:{}},'win32','x64'))
 for(const name of ['../app.exe','https://example.com/app.exe','%2e%2e%2fapp.exe','app.exe?x=1'])assert.throws(()=>safeName(name))
})
test('bundled update key is a public Ed25519 key',()=>{
 const key=crypto.createPublicKey(fs.readFileSync(path.join(__dirname,'../main/update-public-key.pub')))
 assert.equal(key.asymmetricKeyType,'ed25519')
})
