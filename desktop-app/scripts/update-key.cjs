const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const crypto=require('node:crypto')
const {spawnSync}=require('node:child_process')
const publicPath=path.resolve(__dirname,'../main/update-public-key.pub')
const keyDir=path.join(os.homedir(),'.blizflow-update-signing')
const privatePath=path.join(keyDir,'key.dpapi')

function dpapi(value,protect){
 if(process.platform!=='win32')throw Error('Local key access requires Windows. Use the CI signing secret on other platforms.')
 const method=protect?'Protect':'Unprotect'
 const command=`Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::ReadLine()); $r=[Security.Cryptography.ProtectedData]::${method}($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::WriteLine([Convert]::ToBase64String($r))`
 const powershell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const result=spawnSync(powershell,['-NoProfile','-NonInteractive','-Command',command],{input:value.toString('base64')+'\n',encoding:'utf8',windowsHide:true})
 if(result.status!==0)throw Error('Windows DPAPI operation failed.')
 return Buffer.from(result.stdout.trim(),'base64')
}
function privateKey(){
 const bytes=process.env.BLIZFLOW_UPDATE_SIGNING_KEY
  ?Buffer.from(process.env.BLIZFLOW_UPDATE_SIGNING_KEY,'base64')
  :dpapi(fs.readFileSync(privatePath),false)
 try{return crypto.createPrivateKey({key:bytes,format:'der',type:'pkcs8'})}
 finally{bytes.fill(0)}
}
function verifyKey(key){
 const actual=crypto.createPublicKey(key).export({format:'der',type:'spki'})
 const expected=crypto.createPublicKey(fs.readFileSync(publicPath)).export({format:'der',type:'spki'})
 if(!actual.equals(expected))throw Error('Signing key does not match the trusted application key.')
}
if(require.main===module){
 try{
  const command=process.argv[2]
  if(command==='generate'){
   if(fs.existsSync(publicPath)||fs.existsSync(privatePath))throw Error('A signing key already exists. Refusing to overwrite it.')
   const {publicKey,privateKey}=crypto.generateKeyPairSync('ed25519')
   const raw=privateKey.export({format:'der',type:'pkcs8'})
   const protectedKey=dpapi(raw,true);raw.fill(0)
   fs.mkdirSync(keyDir,{recursive:true})
   fs.writeFileSync(privatePath,protectedKey,{flag:'wx'})
   fs.writeFileSync(publicPath,publicKey.export({format:'pem',type:'spki'}),{flag:'wx'})
   console.log('Public key created. Private key is protected by Windows DPAPI at '+privatePath)
  }else if(command==='export-ci'){
   const raw=dpapi(fs.readFileSync(privatePath),false)
   try{verifyKey(crypto.createPrivateKey({key:raw,format:'der',type:'pkcs8'}));process.stdout.write(raw.toString('base64')+'\n')}
   finally{raw.fill(0)}
  }else throw Error('Use generate or export-ci. Export contains a private secret.')
 }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={privateKey,verifyKey}
