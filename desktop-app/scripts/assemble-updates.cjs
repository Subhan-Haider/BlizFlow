const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const yaml=require('js-yaml')
const {verifyManifest,safeName}=require('../main/update-signature.cjs')
const {hashFile}=require('./stage-updates.cjs')
const {version}=require('../package.json')
const key=fs.readFileSync(path.join(__dirname,'../main/update-public-key.pub'))
const [input,output]=process.argv.slice(2)
if(!input||!output)throw Error('Supply an extracted artifact directory and a new output directory.')
if(fs.existsSync(output))throw Error('Output directory must not already exist.')
const files=new Map()
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name)
  if(entry.isDirectory())walk(file)
  else if(/^blizflow-update-(win32|darwin|linux)-(x64|arm64)\.json$/.test(entry.name)){
   const [,platform,arch]=/^blizflow-update-(\w+)-(\w+)\.json$/.exec(entry.name)
   const meta=platform==='win32'?'latest.yml':platform==='darwin'?`latest-${arch}-mac.yml`:arch==='x64'?'latest-linux.yml':`latest-linux-${arch}.yml`
   const info=yaml.load(fs.readFileSync(path.join(dir,meta),'utf8'))
   if(info.version!==version)throw Error('Release version mismatch')
   verifyManifest(JSON.parse(fs.readFileSync(file,'utf8')),key,info,platform,arch)
   const names=[entry.name,meta,...info.files.flatMap(f=>{
    const name=safeName(f.url),artifact=path.join(dir,name)
    if(hashFile(artifact,'sha512','base64')!==f.sha512)throw Error('Artifact checksum mismatch: '+name)
    return fs.existsSync(artifact+'.blockmap')?[name,name+'.blockmap']:[name]
   })]
   for(const name of names){
    const source=path.join(dir,name),previous=files.get(name)
    if(previous&&hashFile(previous,'sha256','hex')!==hashFile(source,'sha256','hex'))throw Error('Conflicting artifact '+name)
    files.set(name,source)
   }
  }
 }
}
walk(path.resolve(input))
if(!files.size)throw Error('No signed update manifests found.')
fs.mkdirSync(output,{recursive:true})
for(const [name,source] of files)fs.copyFileSync(source,path.join(output,name))
fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),[...files.keys()].sort().map(n=>hashFile(path.join(output,n),'sha256','hex')+'  '+n).join('\n')+'\n')
console.log('Verified update assets assembled in '+output)
