const {app,BrowserWindow,Menu,ipcMain,dialog,safeStorage,session,shell,screen,Notification,Tray,nativeImage,net}=require('electron')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const home=pathToFileURL(path.resolve(__dirname,'../build/ui/workspace.html')).href
const icon=path.resolve(__dirname,'../build/ui/icon.png')
const origin='https://blizflow.subhanh.com'
const dir=app.getPath('userData')
const prefs=path.join(dir,'settings.json')
const windows=new Map()
let store,tray,cloud,settings={},active,scheduled,backupError=false
let pending=process.argv.find(a=>a.endsWith('.blizflow'))
try{settings=JSON.parse(fs.readFileSync(prefs,'utf8'))}catch{}
if(settings.lowPower)app.disableHardwareAcceleration()
app.setAppUserModelId('com.subhanh.blizflow.desktop')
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
 const win=new BrowserWindow({width:1360,height:890,minWidth:900,minHeight:620,backgroundColor:'#f4f7fa',icon,show:false,
  title:'BlizFlow Desktop',titleBarStyle:'hidden',titleBarOverlay:{color:'#103831',symbolColor:'#ffffff',height:36},
  webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,preload:path.join(__dirname,'preload.cjs'),partition:'persist:desktop'}})
 const wc=win.webContents, key=wc.id
 windows.set(key,{win,id})
 active=win
 win.on('focus',()=>{active=win})
 win.on('closed',()=>{
  windows.delete(key)
  if(active===win)active=[...windows.values()].at(-1)?.win
  if(!windows.size){cloud?.close();app.quit()}
 })
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',e=>e.preventDefault())
 wc.on('context-menu',(_,p)=>Menu.buildFromTemplate(p.isEditable?
  ['undo','redo','cut','copy','paste','selectAll'].map(role=>({role})):
  [{role:'copy',enabled:!!p.selectionText},{label:'Find records',click:()=>command('find')},{label:'Print view',click:()=>command('print')}]).popup({window:win}))
 wc.on('render-process-gone',()=>{if(!win.isDestroyed()&&dialog.showMessageBoxSync(win,{message:'Workspace closed unexpectedly. Recover saved data?',buttons:['Reload','Close']})===0)win.reload();else win.close()})
 win.once('ready-to-show',()=>win.show())
 win.loadURL(home)
 if(process.platform==='win32'){
  const thumb=nativeImage.createFromPath(icon).resize({width:20,height:20})
  win.setThumbarButtons(['New invoice','Point of sale'].map(tooltip=>({tooltip,icon:thumb,click:()=>command(tooltip,win)})))
 }
 return win
}
function menu(){
 const action=(label,accelerator)=>({label,accelerator,click:()=>command(label)})
 const menu=(label,submenu)=>({label,submenu})
 const roles=(...items)=>items.map(role=>({role}))
 Menu.setApplicationMenu(Menu.buildFromTemplate([
 menu('File',[action('New business'),action('Switch business'),action('New invoice','Ctrl+N'),action('New client'),action('New product'),action('Save','Ctrl+S'),action('Backup','Ctrl+Shift+B'),action('Restore'),action('Export'),action('Print','Ctrl+P'),{role:'quit'}]),
 menu('Edit',[action('Undo record change','Ctrl+Alt+Z'),action('Redo record change','Ctrl+Alt+Y'),...roles('undo','redo','cut','copy','paste','selectAll'),action('Find','Ctrl+K')]),
 menu('View',[action('Sidebar','Ctrl+\\'),action('Toolbar'),action('Status bar'),action('Theme'),...roles('zoomIn','zoomOut','resetZoom','togglefullscreen')]),
 menu('Business',['Overview','Invoices','Clients','Quotes','Inventory','Point of sale','Expenses','Accounting','Projects','Tasks','Reports','Employees','Suppliers','Deals','Orders'].map(x=>action(x))),
 menu('Tools',['Calculator','Labels','Hardware','History','Alerts'].map(x=>action(x))),
 menu('Settings',[action('Settings','Ctrl+,'),action('Preferences'),{label:'Online account',click:()=>account()}]),
 menu('Window',[{label:'New window',accelerator:'Ctrl+Shift+N',click:()=>child(settings.current)},action('Split workspace'),{label:'Minimize all',click:()=>BrowserWindow.getAllWindows().forEach(w=>w.minimize())},...roles('minimize','close')]),
 menu('Help',[action('Guide','F1'),action('Check for updates'),action('About')])
 ]))
}
function setup(){
 store=vaultFactory()
 const local=session.fromPartition('persist:desktop')
 local.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!/^(file|blob|data):/.test(d.url)}))
 for(const partition of [local,session.fromPartition('persist:account')])partition.setPermissionRequestHandler((_,__,cb)=>cb(false))
 const all=store.list()
 if(!all.some(w=>w.id===settings.current))settings.current=all[0]?.id||store.create('').id
 function state(view){
  const id=view.id
  return {...store.read(id),list:store.list(),draft:store.draft(id),version:app.getVersion(),settings,online:net.isOnline(),backupError,associated:!!pending}
 }
 ipcMain.on('write',(event,action,input)=>{
  try{
   const {id}=trusted(event)
   if(action==='draft'){store.draft(id,input);event.returnValue={ok:true};return}
   if(action!=='save')throw Error('Unknown operation')
   const result=store.save(id,input.rev,input.data)
   for(const view of windows.values())if(view.id===id&&event.sender!==view.win.webContents)view.win.webContents.send('command','stale')
   clearTimeout(scheduled);scheduled=setTimeout(rotate,2500)
   event.returnValue=result
  }catch(e){event.returnValue={error:e.message}}
 })
 ipcMain.handle('desktop',async(event,action,input)=>{
  const view=trusted(event),{id,win}=view
  switch(action){
   case 'load':return state(view)
   case 'business':{
    const next=input.create?store.create(input.create):store.read(input.id)
    view.id=settings.current=next.id;persist();return state(view)
   }
   case 'history':return store.history(id)
   case 'previous':return store.read(id,input).data
   case 'online':account(input==='register'?'/sign-up':'/sign-in');return
   case 'preferences':
    for(const k of ['startup','notifications','lowPower','tray','checkUpdates'])if(typeof input[k]==='boolean')settings[k]=input[k]
    if(app.isPackaged&&!process.env.PORTABLE_EXECUTABLE_DIR)app.setLoginItemSettings({openAtLogin:!!settings.startup})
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
    const pick=await dialog.showSaveDialog(win,{defaultPath:'BlizFlow-'+new Date().toISOString().slice(0,10)+'.blizflow',filters:[{name:'Windows user encrypted backup',extensions:['blizflow']}]})
    if(!pick.canceled)await fs.promises.writeFile(pick.filePath,store.backup(id))
    return !pick.canceled
   }
   case 'restore':{
    const file=pending||(await dialog.showOpenDialog(win,{filters:[{name:'BlizFlow backups',extensions:['blizflow','json']}]})).filePaths[0]
    pending=null
    if(!file)return
    if((await fs.promises.stat(file)).size>40000000)throw Error('File too large')
    const buf=await fs.promises.readFile(file)
    return file.endsWith('.json')?JSON.parse(buf.toString()):store.restore(buf)
   }
   case 'updates':{
    const r=await fetch('https://api.github.com/repos/Subhan-Haider/BlizFlow/releases/latest',{signal:AbortSignal.timeout(8000),redirect:'error'})
    if(r.status===404)return 'No public release available.'
    if(!r.ok)throw Error('Release lookup failed')
    const info=await r.json()
    return 'Latest public repository release: '+String(info.tag_name).slice(0,50)+' · Installed '+app.getVersion()
   }
   case 'releases':return shell.openExternal('https://github.com/Subhan-Haider/BlizFlow/releases')
  }
  throw Error('Unsupported action')
 })
 menu();child(settings.current);configureTray()
 setInterval(rotate,30*60*1000).unref()
}
function vaultFactory(){return require('./vault.cjs').vault(dir,safeStorage)}
function configureTray(){
 tray?.destroy();tray=null
 if(!settings.tray)return
 tray=new Tray(icon)
 tray.setToolTip('BlizFlow')
 tray.setContextMenu(Menu.buildFromTemplate([{label:'Show workspace',click:()=>active?.show()},{label:'New invoice',click:()=>command('New invoice')},{role:'quit'}]))
 tray.on('click',()=>active?.show())
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',(_,args)=>{
  pending=args.find(f=>f.endsWith('.blizflow'))
  active?.show();active?.focus();if(pending)command('Restore')
 })
 app.whenReady().then(setup).catch(err=>{dialog.showErrorBox('Unable to open BlizFlow',err.message);app.quit()})
 app.on('will-quit',()=>{clearTimeout(scheduled);store?.close()})
}
