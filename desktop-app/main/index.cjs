const {app,BrowserWindow,Menu,ipcMain,dialog,safeStorage,session,shell,screen,Notification,Tray,nativeImage,net}=require('electron')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const home=pathToFileURL(path.resolve(__dirname,'../build/ui/workspace.html')).href
const icon=path.resolve(__dirname,'../build/ui/icon.png')
const origin='https://blizflow.subhanh.com'
const dir=app.getPath('userData')
const prefs=path.join(dir,'settings.json')
const windows=new Map()
const syncing=new Set(), draftVersions=new Map()
const bridge=require('../cloud/bridge.cjs')
const version=require('../package.json').version
function changed(id,win){
 for(const view of windows.values()) if(view.id===id&&view.win!==win) view.win.webContents.send('command','stale')
 clearTimeout(scheduled);scheduled=setTimeout(rotate,2500)
}
async function transfer(view,expected){
 const {id,win}=view
 if(syncing.size)throw Error('Another transfer is in progress.')
 if(!cloud||cloud.isDestroyed()){account();throw Error('Sign in to your verified account, then choose Sync again.')}
 const workspace=store.read(id)
 if(workspace.rev!==expected)throw Error('Workspace changed. Reopen this business first.')
 syncing.add(id)
 try{
  const wc=cloud.webContents
  await wc.loadURL(bridge.URL)
  const {data,conflicts}=await bridge.sync(wc,workspace,async({uid,email})=>{
   if(store.list().some(other=>other.id!==id&&store.read(other.id).data.cloudBaseline?.some(x=>x.uid===uid)))throw Error('This account is paired with a different business.')
   if(workspace.data.cloudBaseline?.some(x=>x.uid!==uid))throw Error('Wrong account for this workspace.')
   return (await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Sync this business'],defaultId:0,cancelId:0,
    message:'Exchange data with '+(email||uid)+'?',
    detail:'Business: '+workspace.data.business+'\nLocal client contacts and eligible single-line invoice summaries will be exchanged with this website account. Review the account before continuing. Itemized, discounted, taxed or conflicted records are skipped.'})).response===1
  })
  store.save(id,expected,data)
  changed(id,win)
  return {state:stateFor(view),conflicts}
 }finally{syncing.delete(id)}
}
let stateFor
let store,tray,cloud,updates,settings={},active,scheduled,backupError=false
let pending=process.argv.find(a=>a.endsWith('.blizflow'))
try{settings=JSON.parse(fs.readFileSync(prefs,'utf8'))}catch{}
if(settings.lowPower)app.disableHardwareAcceleration()
if(process.platform==='win32')app.setAppUserModelId('com.subhanh.blizflow.desktop')
function persist(){fs.writeFileSync(prefs,JSON.stringify(settings))}
function command(name,win=active){
 if(win&&!win.isDestroyed()){win.show();win.focus();win.webContents.send('command',name)}
}
function account(route='/sign-in'){
 if(cloud&&!cloud.isDestroyed()){cloud.show();cloud.focus();return}
 cloud=new BrowserWindow({width:1210,height:830,title:'BlizFlow account',icon,webPreferences:{partition:'persist:account',sandbox:true,contextIsolation:true,nodeIntegration:false}})
 cloud.removeMenu()
 const wc=cloud.webContents
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',(e,url)=>{if(new URL(url).origin!==origin)e.preventDefault()})
 wc.on('will-redirect',(e,url)=>{if(new URL(url).origin!==origin)e.preventDefault()})
 cloud.loadURL(origin+route).catch(()=>{if(!cloud.isDestroyed()){cloud.close();dialog.showErrorBox('Account unavailable','Check your connection. Local workspaces are still available.')}})
}
function rotate(){
 store.rotate().then(()=>{backupError=false}).catch(()=>{backupError=true;command('backupError')})
}
function trusted(e){
 const view=windows.get(e.sender.id)
 if(!view||e.senderFrame!==e.sender.mainFrame||e.senderFrame.url!==home)throw Error('Access denied')
 return view
}
function child(id){
 const saved=settings.window
 const valid=saved&&['x','y','width','height'].every(k=>Number.isSafeInteger(saved[k]))
 const work=valid?screen.getDisplayMatching(saved).workArea:screen.getPrimaryDisplay().workArea
 const frame=valid&&!windows.size?{
  width:Math.min(work.width,Math.max(saved.width,900)),height:Math.min(work.height,Math.max(saved.height,620))
 }:{width:Math.min(1360,work.width),height:Math.min(890,work.height)}
 if(valid&&!windows.size){
  frame.x=Math.max(work.x,Math.min(saved.x,work.x+work.width-frame.width))
  frame.y=Math.max(work.y,Math.min(saved.y,work.y+work.height-frame.height))
 }
 const win=new BrowserWindow({...frame,minWidth:900,minHeight:620,backgroundColor:'#f4f7fa',icon,show:false,
  title:'BlizFlow Desktop',...(process.platform==='win32'?{titleBarStyle:'hidden',titleBarOverlay:{color:'#103831',symbolColor:'#ffffff',height:36}}:{}),
  webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,preload:path.join(__dirname,'preload.cjs'),partition:'persist:desktop'}})
 const wc=win.webContents, key=wc.id
 windows.set(key,{win,id})
 active=win
 win.on('focus',()=>{active=win})
 win.on('close',()=>{
   if(windows.size===1){
    settings.window=win.getNormalBounds()
    settings.maximized=win.isMaximized()
    settings.current=windows.get(key).id
    persist()
   }
 })
 win.on('closed',()=>{
  windows.delete(key)
  if(active===win)active=[...windows.values()].at(-1)?.win
  if(!windows.size){if(cloud&&!cloud.isDestroyed())cloud.close();app.quit()}
 })
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',e=>e.preventDefault())
 wc.on('before-input-event',(event,input)=>{if(input.key==='Escape'&&win.isKiosk()){event.preventDefault();win.setKiosk(false)}})
 wc.on('context-menu',(_,p)=>Menu.buildFromTemplate(p.isEditable?
  ['undo','redo','cut','copy','paste','selectAll'].map(role=>({role})):
  [{role:'copy',enabled:!!p.selectionText},{label:'Find records',click:()=>command('find')},{label:'Print view',click:()=>command('print')}]).popup({window:win}))
 wc.on('render-process-gone',()=>{if(!win.isDestroyed()&&dialog.showMessageBoxSync(win,{message:'Workspace closed unexpectedly. Recover saved data?',buttons:['Reload','Close']})===0)win.reload();else win.close()})
 win.once('ready-to-show',()=>{if(settings.maximized&&windows.size===1)win.maximize();win.show()})
 win.loadURL(home)
 if(process.platform==='win32'){
  const thumb=nativeImage.createFromPath(icon).resize({width:20,height:20})
  win.setThumbarButtons(['New invoice','Point of sale'].map(tooltip=>({tooltip,icon:thumb,click:()=>command(tooltip,win)})))
 }
 return win
}
function menu(){
 const action=(label,accelerator)=>({label,accelerator:accelerator?.replace(/^Ctrl/,'CommandOrControl'),click:()=>command(label)})
 let menuIndex=0
 const menu=(label,submenu)=>({id:'bliz-menu-'+menuIndex++,label,submenu})
 const roles=(...items)=>items.map(role=>({role}))
 Menu.setApplicationMenu(Menu.buildFromTemplate([
 ...(process.platform==='darwin'?[{label:'BlizFlow',submenu:[...roles('about'),{type:'separator'},...roles('hide','hideOthers','unhide'),{type:'separator'},...roles('quit')]}]:[]),
 menu('File',[action('New business'),action('Switch business'),action('New invoice','Ctrl+N'),action('New client'),action('New product'),action('Save','Ctrl+S'),action('Backup','Ctrl+Shift+B'),action('Restore'),action('Export'),action('Print','Ctrl+P'),{role:'quit'}]),
 menu('Edit',[action('Undo record change','Ctrl+Alt+Z'),action('Redo record change','Ctrl+Alt+Y'),...roles('undo','redo','cut','copy','paste','selectAll'),action('Find','Ctrl+K')]),
 menu('View',[action('Sidebar','Ctrl+\\'),action('Toolbar'),action('Status bar'),action('Theme'),action('Reset layout'),...roles('zoomIn','zoomOut','resetZoom','togglefullscreen')]),
 menu('Business',['Overview','Invoices','Clients','Quotes','Inventory','Point of sale','Expenses','Accounting','Projects','Tasks','Reports','Employees','Suppliers','Deals','Orders'].map(x=>action(x))),
 menu('Tools',['Diagnostics','Calculator','Labels','Hardware','History','Alerts'].map(x=>action(x))),
 menu('Settings',[action('Settings'),action('Preferences','Ctrl+,'), action('Sync'),{label:'Online account',click:()=>account()}]),
 menu('Window',[{label:'New window',accelerator:'CommandOrControl+Shift+N',click:()=>child(windows.get(active?.webContents.id)?.id||settings.current)},action('Split workspace'),{label:'Cashier fullscreen (Esc to exit)',click:()=>{if(!active)return;command('Point of sale');active.setKiosk(true)}},{label:'Minimize all',click:()=>BrowserWindow.getAllWindows().forEach(w=>w.minimize())},...roles('minimize','close')]),
 menu('Help',[action('Guide','F1'),action('Check for updates'),{label:'BlizFlow Support',click:()=>shell.openExternal('https://support.subhanh.com/')},action('About')])
 ]))
}
async function setup(){
 store=await require('./vault.cjs').openVault(dir,safeStorage)
 updates=require('./auto-updates.cjs').createUpdates(app,status=>{
  if(status.status==='downloaded'){
   command('updateReady')
   if(settings.notifications&&Notification.isSupported())new Notification({title:'BlizFlow update ready',body:'Restart BlizFlow to install version '+status.version,icon}).show()
  }
 })
 updates.setEnabled(settings.checkUpdates!==false)
 if(settings.checkUpdates!==false){const initial=setTimeout(()=>updates.check(),10000);initial.unref()}
 const local=session.fromPartition('persist:desktop')
 local.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!/^(file|blob|data):/.test(d.url)}))
 for(const partition of [local,session.fromPartition('persist:account')])partition.setPermissionRequestHandler((_,__,cb)=>cb(false))
 const all=store.list()
 if(!all.some(w=>w.id===settings.current))settings.current=all[0]?.id||store.create('').id
 function state(view){
  view.draftVersion=draftVersions.get(view.id)||0
  const id=view.id
  return {...store.read(id),list:store.list(),draft:store.draft(id),platform:process.platform,installed:app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR,version,settings,online:net.isOnline(),backupError,associated:!!pending}
 }
 stateFor=state
 ipcMain.on('write',(event,action,input)=>{
  try{
   const source=trusted(event), {id}=source
   if(syncing.has(id))throw Error('Sync in progress. Retry after completion.')
   if(action==='draft'){
    if(source.draftVersion!==(draftVersions.get(id)||0))throw Error('Draft changed in another window. Reopen business.')
    store.draft(id,input)
    draftVersions.set(id,++source.draftVersion)
    event.returnValue={ok:true};return
   }
   if(action!=='save')throw Error('Unknown operation')
   if(input.invoiceSave&&source.draftVersion!==draftVersions.get(id)&&draftVersions.has(id))throw Error('Invoice draft changed in another window. Reopen this business before saving.')
   const result=store.save(id,input.rev,input.data)
   changed(id,source.win)
   event.returnValue=result
  }catch(e){event.returnValue={error:e.message}}
 })
 ipcMain.handle('desktop',async(event,action,input)=>{
  const view=trusted(event),{id,win}=view
  switch(action){
   case 'load':return state(view)
   case 'chartConfig':{
    const config=view.chartConfig
    delete view.chartConfig
    return config??null
   }
   case 'chart':{
    if(input?.action==='window'){
     const config=input.config
     if(!Array.isArray(config?.widgets)||JSON.stringify(config).length>65536)throw Error('Invalid chart configuration')
     const tab=child(id)
     windows.get(tab.webContents.id).chartConfig=config
     return {opened:true}
    }
    return require('./chart.cjs')(win,input)
   }
   case 'devices':return require('./devices.cjs')(win,input,dir)
   case 'menu':{
    if(!Number.isInteger(input)||input<0||input>7)return
    Menu.getApplicationMenu().getMenuItemById('bliz-menu-'+input)?.submenu.popup({window:win})
    return
   }
   case 'sync':return transfer(view,input)
   case 'restoreCopy':{
    delete input.cloudBaseline
    const restored=store.restoreCopy(input)
    view.id=settings.current=restored.id;persist();changed(view.id,win)
    return state(view)
   }
   case 'detach':{
    if(typeof input!=='string'||input.length>40)throw Error('Invalid tab')
    const tab=child(id)
    tab.webContents.once('did-finish-load',()=>command(input,tab))
    return
   }
   case 'business':{
    const next=input.create?store.create(input.create):store.read(input.id)
    view.id=settings.current=next.id;persist();return state(view)
   }
   case 'list':return store.list()
   case 'history':return store.history(id)
   case 'previous':return store.read(id,input).data
   case 'online':account(input==='register'?'/sign-up':'/sign-in');return
   case 'preferences':
    if(typeof input.startup==='boolean'&&app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR){
     if(process.platform==='linux')require('./startup.cjs').setLinuxStartup(input.startup,process.env.APPIMAGE||process.execPath)
     else app.setLoginItemSettings({openAtLogin:input.startup})
    }
    for(const k of ['startup','notifications','lowPower','tray','checkUpdates'])if(typeof input[k]==='boolean')settings[k]=input[k]
    if(typeof input.checkUpdates==='boolean'){
     updates.setEnabled(input.checkUpdates)
     if(input.checkUpdates)updates.check()
    }
    persist();configureTray();return settings
   case 'notify':if(settings.notifications&&Notification.isSupported())new Notification({title:'BlizFlow',body:String(input).slice(0,120),icon}).show();return
   case 'split':{
    const bounds=screen.getDisplayMatching(win.getBounds()).workArea
    const width=Math.floor(bounds.width/2)
    if(width<900)return false
    win.unmaximize();win.setBounds({...bounds,width});child(id).setBounds({...bounds,x:bounds.x+width,width});return true
   }
   case 'hardware':return {printers:(await win.webContents.getPrintersAsync()).map(p=>({name:p.displayName,default:p.isDefault})),displays:screen.getAllDisplays().map(d=>d.size),path:dir,online:net.isOnline()}
   case 'folder':return shell.openPath(store.folder)
   case 'backup':{
    const pick=await dialog.showSaveDialog(win,{defaultPath:'BlizFlow-'+new Date().toISOString().slice(0,10)+'.blizflow',filters:[{name:'Encrypted backup',extensions:['blizflow']}]})
    if(!pick.canceled)await fs.promises.writeFile(pick.filePath,await store.backup(id))
    return !pick.canceled
   }
   case 'restore':{
    const file=pending||(await dialog.showOpenDialog(win,{filters:[{name:'BlizFlow backups',extensions:['blizflow','json']}]})).filePaths[0]
    pending=null
    if(!file)return
    if((await fs.promises.stat(file)).size>40000000)throw Error('File too large')
    const buf=await fs.promises.readFile(file)
    const data=file.endsWith('.json')?JSON.parse(buf.toString()):await store.restore(buf)
    delete data.cloudBaseline
    return data
   }
   case 'updates':{
    if(!app.isPackaged)return require('./updates.cjs').checkRelease(version)
    return updates.check(true)
   }
   case 'updateStatus':return updates.status()
   case 'installUpdate':{
    if(updates.status().status!=='downloaded')throw Error('No verified update is ready.')
    const answer=await dialog.showMessageBox(win,{type:'question',message:'Restart and install the verified update?',detail:'Your saved workspace data will be preserved.',buttons:['Cancel','Restart and install'],defaultId:0,cancelId:0})
    if(answer.response===1)updates.install()
    return
   }
   case 'releases':return shell.openExternal('https://github.com/Subhan-Haider/BlizFlow/releases')
   case 'builds':return shell.openExternal('https://github.com/Subhan-Haider/BlizFlow/actions/workflows/desktop.yml')
   case 'support':return shell.openExternal('https://support.subhanh.com/')
   case 'aboutWebsite':return shell.openExternal('https://about.subhanh.com/')
   case 'githubProfile':return shell.openExternal('https://github.com/Subhan-Haider')
  }
  throw Error('Unsupported action')
 })
 menu();child(settings.current);configureTray()
 setInterval(rotate,30*60*1000).unref()
}
function configureTray(){
 tray?.destroy();tray=null
 if(!settings.tray)return
 tray=new Tray(process.platform==='darwin'?nativeImage.createFromPath(icon).resize({width:18,height:18}):icon)
 tray.setToolTip('BlizFlow')
 tray.setContextMenu(Menu.buildFromTemplate([{label:'Show workspace',click:()=>active?.show()},{label:'New invoice',click:()=>command('New invoice')},{role:'quit'}]))
 tray.on('click',()=>active?.show())
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('open-file',(event,file)=>{
  event.preventDefault()
  if(!file.endsWith('.blizflow'))return
  pending=file
  if(active&&!active.isDestroyed()){active.show();active.focus();command('Restore')}
 })
 app.on('second-instance',(_,args)=>{
  pending=args.find(f=>f.endsWith('.blizflow'))
  active?.show();active?.focus();if(pending)command('Restore')
 })
 app.whenReady().then(setup).catch(err=>{dialog.showErrorBox('Unable to open BlizFlow',err.message);app.quit()})
 app.on('will-quit',()=>{clearTimeout(scheduled);store?.close()})
}
