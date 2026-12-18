const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const {verifyManifest}=require('./update-signature.cjs')
const {repository,compareVersions}=require('./updates.cjs')

function supported(app){
 if(!app.isPackaged)return 'Automatic updates require an installed build.'
 if(process.windowsStore||process.env.PORTABLE_EXECUTABLE_DIR)return 'This edition is updated through its original distribution channel.'
 if(process.platform==='win32'&&!fs.existsSync(path.join(process.resourcesPath,'blizflow-nsis-update')))return 'Automatic updates require the NSIS installer.'
 if(process.platform==='linux'&&!process.env.APPIMAGE)return 'Automatic updates require an AppImage.'
 if(process.platform==='darwin'){
  const bundle=path.resolve(process.execPath,'../../..')
  const result=spawnSync('/usr/bin/codesign',['-dv','--verbose=4',bundle],{encoding:'utf8'})
  if(result.status!==0||!/Authority=Developer ID Application:/.test(result.stderr||''))return 'Automatic updates require a Developer ID signed macOS app.'
 }
 return null
}
async function fetchManifest(version,platform,arch){
 if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid release version')
 const url=`${repository}/releases/download/v${version}/blizflow-update-${platform}-${arch}.json`
 const response=await fetch(url,{signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error('Signed update manifest is unavailable')
 const text=await response.text()
 if(text.length>150000)throw Error('Update manifest is too large')
 return JSON.parse(text)
}
function createUpdates(app,onChange){
 const reason=supported(app),installed=app.getVersion()
 let state={status:reason?'unsupported':'idle',installed,reason},enabled=true,checking=null,downloading=false,timer
 const publish=(status,extra={})=>{state={status,installed,...extra};onChange?.(state)}
 let updater
 if(!reason){
  updater=require('electron-updater').autoUpdater
  updater.logger=null
  updater.autoDownload=false
  updater.autoInstallOnAppQuit=false
  updater.allowPrerelease=false
  if(process.platform==='darwin')updater.channel='latest-'+process.arch
  updater.allowDowngrade=false
  updater.on('error',()=>{
   if(downloading||state.status==='downloaded'){
    downloading=false;updater.autoInstallOnAppQuit=false
    publish('unavailable',{reason:'The update could not be verified or prepared. No update was installed.'})
   }
  })
  updater.on('download-progress',p=>{if(downloading)publish('downloading',{version:state.version,percent:Math.round(p.percent)})})
  updater.on('update-downloaded',info=>{
   downloading=false
   updater.autoInstallOnAppQuit=enabled
   publish('downloaded',{version:info.version})
  })
 }
 async function check(manual=false){
  if(!enabled&&!manual)return state
  if(!updater||downloading||state.status==='downloaded')return state
  if(checking)return checking
  checking=(async()=>{
   publish('checking')
   try{
    const result=await updater.checkForUpdates()
    if(!result?.isUpdateAvailable){publish('current',{version:result?.updateInfo?.version});return state}
    const info=result.updateInfo
    if(compareVersions(info.version,installed)!==1)throw Error('Invalid update version')
    const envelope=await fetchManifest(info.version,process.platform,process.arch)
    verifyManifest(envelope,fs.readFileSync(path.join(__dirname,'update-public-key.pub')),info,process.platform,process.arch)
    if(!enabled&&!manual){publish('idle');return state}
    downloading=true
    publish('downloading',{version:info.version,percent:0})
    updater.downloadUpdate().catch(()=>{downloading=false;publish('unavailable',{reason:'The verified update could not be downloaded.'})})
   }catch(e){
    if(e.code==='ERR_UPDATER_NO_PUBLISHED_VERSIONS')publish('no-release')
    else publish('unavailable',{reason:'Could not verify or check the published update. No update was installed.'})
   }
   return state
  })()
  try{return await checking}finally{checking=null}
 }
 function setEnabled(value){
  enabled=value
  if(updater)updater.autoInstallOnAppQuit=enabled&&state.status==='downloaded'
  clearInterval(timer)
  if(enabled&&updater){timer=setInterval(()=>check(),6*60*60*1000);timer.unref()}
 }
 function install(){
  if(!updater||state.status!=='downloaded')throw Error('No verified update is ready.')
  updater.quitAndInstall(false,true)
 }
 return {check,setEnabled,install,status:()=>state}
}
module.exports={createUpdates,supported,fetchManifest}
