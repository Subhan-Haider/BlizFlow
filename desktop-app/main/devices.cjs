const {app,dialog,screen,net,safeStorage,shell}=require('electron')
const fs=require('node:fs/promises')
const path=require('node:path')
const os=require('node:os')

const sizes=['A4','Letter','Legal','A5']
const jobs=new WeakSet()
const devices=async win=>(await win.webContents.getPrintersAsync()).map(p=>({
 name:p.name,label:p.displayName||p.name,default:Boolean(p.isDefault)
}))
function options(input){
 return {
  printer:typeof input?.printer==='string' && input.printer.length<=512?input.printer:'',
  size:sizes.includes(input?.size)?input.size:'A4',
  landscape:input?.landscape===true,
  color:input?.color!==false,
  background:input?.background!==false
 }
}
async function readSettings(dir){
 try{return options(JSON.parse(await fs.readFile(path.join(dir,'devices.json'),'utf8')))}
 catch(error){if(error.code!=='ENOENT') throw error;return options()}
}
async function health(win,dir){
 const stat=await fs.statfs(dir)
 const files=await Promise.all(['business.sqlite','business.sqlite-wal','business.sqlite-shm'].map(name=>
  fs.stat(path.join(dir,name)).then(s=>s.size,()=>0)))
 const backups=await fs.readdir(path.join(dir,'Backups')).catch(()=>[])
 const printers=await devices(win).then(rows=>rows.length,()=>null)
 return {
  'BlizFlow':app.getVersion(),
  'Electron':process.versions.electron,
  'System':process.platform+' '+os.release()+' '+process.arch,
  'Network signal':net.isOnline()?'Network detected':'Offline',
  'OS key protection':await safeStorage.isAsyncEncryptionAvailable()?'Available':'Unavailable',
  'Database size':(files.reduce((n,m)=>n+m,0)/1048576).toFixed(2)+' MiB',
  'Disk space available':(stat.bavail*stat.bsize/1073741824).toFixed(1)+' GiB',
  'Backup files':backups.filter(name=>name.endsWith('.blizflow')).length,
  'App memory (resident)':Math.round(app.getAppMetrics().reduce((n,p)=>n+p.memory.workingSetSize,0)/1024)+' MiB',
  'Installed printers':printers??'Discovery failed',
  'Displays':screen.getAllDisplays().length
 }
}
async function exportFile(win,type,generate){
 const name=type==='pdf'?'Document':'Diagnostics'
 const pick=await dialog.showSaveDialog(win,{
  defaultPath:path.join(app.getPath('documents'),'BlizFlow-'+name+'-'+new Date().toISOString().slice(0,10)+'.'+type),
  filters:[{name,extensions:[type]}]
 })
 if(pick.canceled)return {cancelled:true}
 if(path.extname(pick.filePath).toLowerCase()!=='.'+type)throw Error('Incorrect file extension')
 const content=await generate()
 await fs.writeFile(pick.filePath,content)
 return {name:path.basename(pick.filePath)}
}
module.exports=async function handle(win,input,dir){
 const command=input?.action
 if(command==='health')return health(win,dir)
 if(command==='discover'){
  const [settings,printers]=await Promise.all([readSettings(dir),devices(win).catch(()=>null)])
  return {settings,printers,displays:screen.getAllDisplays().map(d=>({width:d.size.width,height:d.size.height,scale:d.scaleFactor}))}
 }
 if(command==='directory')return shell.openPath(dir)
 if(jobs.has(win))throw Error('Finish the current operation first.')
 jobs.add(win)
 try{
  if(command==='report')return await exportFile(win,'json',async()=>JSON.stringify(await health(win,dir),null,2))
  const cfg=options(input)
  if(command==='save'||command==='print'){
   if(cfg.printer && !(await devices(win)).some(p=>p.name===cfg.printer))throw Error('Printer no longer available. Refresh the list.')
 let documentWindow
 try{
  if(command==='report')return await exportFile(win,'json',async()=>JSON.stringify(await health(win,dir),null,2))
  const cfg=options(input)
  let destination
  if(command==='save'||command==='print'){
   const available=await devices(win)
   destination=available.find(p=>cfg.printer?p.name===cfg.printer:p.default)
   if(cfg.printer&&!destination)throw Error('Printer no longer available. Refresh the list.')
   if(command==='save'){
    await fs.writeFile(path.join(dir,'devices.json'),JSON.stringify(cfg))
    return true
   }
  }
  const shared={landscape:cfg.landscape,pageSize:cfg.size,printBackground:cfg.background}
  if(command==='pdf')return await exportFile(win,'pdf',()=>win.webContents.printToPDF(shared))
  if(command==='print')return await new Promise((resolve,reject)=>{
   win.webContents.print({...shared,color:cfg.color,deviceName:cfg.printer,silent:false},(ok,reason)=>{
  let mode=command
  if(command==='print'){
   // The Windows dialog cannot preview Electron print jobs. Use our rendered
   // proof, then explicitly confirm the destination before dispatching.
   if(!destination)throw Error('Select a printer first.')
   if(/Microsoft Print to PDF/i.test(destination.name))mode='pdf'
   else{
    const answer=await dialog.showMessageBox(win,{type:'question',title:'Print document',
     message:'Print to '+destination.label+'?',detail:[cfg.size,cfg.landscape?'Landscape':'Portrait',cfg.color?'Color':'Grayscale','All pages'].join(' · '),
     buttons:['Cancel','Print'],defaultId:0,cancelId:0})
    if(answer.response!==1)return {cancelled:true}
   }
  }
  const output={...shared,color:cfg.color,deviceName:destination?.name,silent:true}
  if(input.chart&&['print','preview','pdf'].includes(mode))
   return await require('./chart.cjs')(win,{action:mode,svg:input.chart},mode==='print'?output:shared)
  if(input.invoices)documentWindow=await require('./invoice.cjs').prepare(input.invoices)
  const target=(documentWindow||win).webContents
  if(mode==='preview')return await target.printToPDF(shared)
  if(mode==='pdf')return await exportFile(win,'pdf',()=>target.printToPDF(shared))
  if(mode==='print')return await new Promise((resolve,reject)=>{
   target.print(output,(ok,reason)=>{
    if(ok)resolve({printed:true})
    else if(/cancel/i.test(reason))resolve({cancelled:true})
    else reject(Error('Print failed. Check your Windows printer queue.'))
   })
  })
  throw Error('Unknown device action')
 } finally{jobs.delete(win)}
 } finally{jobs.delete(win);documentWindow?.destroy()}
}
