const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const yaml=require('js-yaml')
const {safeName}=require('../main/update-signature.cjs')

function stageUpdates(dist,dest,platform,arch){
 const metadata=platform==='win32'?'latest.yml':platform==='darwin'?'latest-mac.yml':arch==='x64'?'latest-linux.yml':`latest-linux-${arch}.yml`
 const source=path.join(dist,metadata)
 const info=yaml.load(fs.readFileSync(source,'utf8'))
 if(!Array.isArray(info?.files)||!info.files.length)throw Error('Update metadata has no files')
 for(const file of info.files){
  const name=safeName(file.url),artifact=path.join(dist,name)
  if(!fs.existsSync(artifact))throw Error('Missing update artifact '+name)
  const block=artifact+'.blockmap'
  if(fs.existsSync(block))fs.copyFileSync(block,path.join(dest,name+'.blockmap'))
 }
 const target=platform==='darwin'?`latest-${arch}-mac.yml`:metadata
 fs.copyFileSync(source,path.join(dest,target))
 return target
}
function hashFile(file,algorithm,encoding){
 const hash=crypto.createHash(algorithm),fd=fs.openSync(file,'r'),buf=Buffer.alloc(1024*1024)
 try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)hash.update(buf.subarray(0,n))}
 finally{fs.closeSync(fd)}
 return hash.digest(encoding)
}
if(require.main===module)stageUpdates(...process.argv.slice(2))
module.exports={stageUpdates,hashFile}
