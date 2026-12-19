const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const yaml=require('js-yaml')
const {privateKey,verifyKey}=require('./update-key.cjs')
const {safeName}=require('../main/update-signature.cjs')
const {hashFile}=require('./stage-updates.cjs')

try{
 const [dir,metadata,platform,arch]=process.argv.slice(2)
 if(!dir||!metadata||!['win32','darwin','linux'].includes(platform)||!['x64','arm64'].includes(arch))throw Error('Supply release directory, metadata filename, platform and architecture.')
 const info=yaml.load(fs.readFileSync(path.join(dir,safeName(metadata)),'utf8'))
 if(!/^\d+\.\d+\.\d+$/.test(info.version)||!Array.isArray(info.files)||!info.files.length||info.packages)throw Error('Invalid stable update metadata.')
 const files=info.files.map(file=>{
  const name=safeName(file.url),sha512=hashFile(path.join(dir,name),'sha512','base64')
  if(sha512!==file.sha512)throw Error('Artifact checksum mismatch for '+name)
  return {name,sha512}
 })
 const key=privateKey();verifyKey(key)
 const payload=Buffer.from(JSON.stringify({version:info.version,platform,arch,files}))
 const envelope={payload:payload.toString('base64'),signature:crypto.sign(null,payload,key).toString('base64')}
 fs.writeFileSync(path.join(dir,`blizflow-update-${platform}-${arch}.json`),JSON.stringify(envelope)+'\n')
 // Refresh checksums after adding the signed manifest.
 function list(folder,prefix=''){
  return fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>{
   const name=prefix+e.name
   return e.isDirectory()?list(path.join(folder,e.name),name+'/'):e.isFile()&&name!=='SHA256SUMS.txt'?[name]:[]
  })
 }
 const names=list(dir).sort()
 fs.writeFileSync(path.join(dir,'SHA256SUMS.txt'),names.map(n=>hashFile(path.join(dir,n),'sha256','hex')+'  '+n).join('\n')+'\n')
 console.log('Signed update metadata for '+platform+' '+arch)
}catch(e){console.error(e.message);process.exitCode=1}
