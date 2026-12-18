const fs=require('node:fs')
const path=require('node:path')
const {stageUpdates,hashFile}=require('./stage-updates.cjs')
const {spawnSync}=require('node:child_process')
const {version}=require('../package.json')

const platform=process.platform,arch=process.arch
if(!['linux','darwin'].includes(platform)||!['x64','arm64'].includes(arch))throw Error('Build on Linux or macOS with x64 or arm64 Node.js.')
const linux=platform==='linux',label=linux?'linux':'mac'
const targets=linux?['--linux','AppImage','tar.gz']:['--mac','dmg','zip']
const result=spawnSync(process.execPath,['scripts/package.cjs',...targets,'--'+arch],{
 stdio:'inherit',env:{...process.env,CSC_IDENTITY_AUTO_DISCOVERY:process.env.CSC_LINK?'true':'false'}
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
for(const name of names){
 const dest=path.join(release,name)
 fs.copyFileSync(path.join(output,name),dest)
}
stageUpdates(output,release,platform,arch)
const sums=fs.readdirSync(release,{withFileTypes:true}).filter(e=>e.isFile()&&e.name!=='SHA256SUMS.txt').map(e=>e.name).sort()
 .map(name=>hashFile(path.join(release,name),'sha256','hex')+'  '+name)
fs.writeFileSync(path.join(release,'SHA256SUMS.txt'),sums.join('\n')+'\n')
console.log('Packages staged in '+release)
