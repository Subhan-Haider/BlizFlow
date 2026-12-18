const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const {spawnSync}=require('node:child_process')
const {version}=require('../package.json')

const platform=process.platform,arch=process.arch
if(!['linux','darwin'].includes(platform)||!['x64','arm64'].includes(arch))throw Error('Build on Linux or macOS with x64 or arm64 Node.js.')
const linux=platform==='linux',label=linux?'linux':'mac'
const targets=linux?['--linux','AppImage','tar.gz']:['--mac','dmg','zip']
const result=spawnSync(process.execPath,['scripts/package.cjs',...targets,'--'+arch],{
 stdio:'inherit',env:{...process.env,CSC_IDENTITY_AUTO_DISCOVERY:'false'}
})
if(result.error)throw result.error
if(result.status!==0)process.exit(result.status??1)
const output=path.resolve('dist'),release=path.join(output,'unix-release')
const stem=`BlizFlow-${version}-${label}-${arch}`
const names=(linux?['AppImage','tar.gz']:['dmg','zip']).map(ext=>stem+'.'+ext)
for(const name of names){
 const file=path.join(output,name)
 if(!fs.existsSync(file)||!fs.statSync(file).size)throw Error('Missing build artifact '+name)
}
fs.mkdirSync(release,{recursive:true})
const sums=[]
for(const name of names){
 const dest=path.join(release,name)
 fs.copyFileSync(path.join(output,name),dest)
 const hash=createHash('sha256')
 // Stream large installer files instead of loading them into memory.
 const fd=fs.openSync(dest,'r'),buffer=Buffer.alloc(1024*1024)
 try{let count;while((count=fs.readSync(fd,buffer,0,buffer.length,null))>0)hash.update(buffer.subarray(0,count))}
 finally{fs.closeSync(fd)}
 sums.push(hash.digest('hex')+'  '+name)
}
fs.writeFileSync(path.join(release,'SHA256SUMS.txt'),sums.join('\n')+'\n')
console.log('Packages staged in '+release)
