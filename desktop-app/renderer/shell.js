const display=n=>({Overview:'Dashboard',Deals:'CRM', 'Point of sale':'Point of Sale',Alerts:'Notifications',History:'Activity',Accounting:'Journal'}[n]||n)
const icons='layout-dashboard file-text users chart-column receipt package shopping-cart handshake percent clipboard-list truck folder-kanban list-checks notebook-pen truck contact wallet bell history settings'.split(' ')
const tabs=new Set(['Overview'])
const utility=$('#utility')
const notice=text=>$('#saveState').textContent=text
function popup(label){
 $('#utility h2').textContent=label
 const el=$('#utility section')
 el.replaceChildren()
 if(!utility.open)utility.showModal()
 return el
}
$('#utility button').onclick=()=>utility.close()
function chromeUI(){
 $('#switch').textContent=db.business||'New business'
 $('#caption').textContent=display(page)+'   /   '+(db.business||'Local workspace')
 tabs.add(page)
 $('#tabs').replaceChildren()
 for(const name of tabs){
  const tab=action($('#tabs'),display(name),()=>go(name))
  tab.ondblclick=()=>request('detach',name)
  tab.oncontextmenu=event=>{
    event.preventDefault()
    const options=popup(display(name))
    action(options,'Open in new window',()=>{utility.close();request('detach',name)})
    action(options,'Close other tabs',()=>{tabs.clear();tabs.add('Overview');utility.close();go(name)})
  }
  tab.classList.toggle('active',page===name)
  if(name!=='Overview'){
   const close=action($('#tabs'),'×',()=>{tabs.delete(name);go(page===name?'Overview':page)})
   close.title='Close '+display(name)
  }
 }
 $('#tabs button.active')?.scrollIntoView({block:'nearest',inline:'nearest'})
 for(const button of document.querySelectorAll('nav button'))button.classList.toggle('selected',button.dataset.page===page)
}
function styleUI(){
 const attr=document.body.dataset
 attr.scheme=localStorage.scheme||'system'
 attr.accent=localStorage.accent||'green'
 attr.density=localStorage.density||'comfortable'
 attr.size=localStorage.size||'regular'
 for(const item of ['Sidebar','Toolbar','Status bar','motion'])document.body.classList.toggle(item.replace(' ',''),localStorage[item]==='off')
 document.body.classList.toggle('dark',attr.scheme==='dark'||(attr.scheme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',styleUI)
function preferences(){
 const el=popup('Preferences')
 for(const [key,options] of Object.entries({scheme:['system','light','dark','contrast'],accent:['green','blue'],density:['comfortable','compact','spacious'],size:['regular','large'],motion:['on','off'],Sidebar:['on','off'],Toolbar:['on','off'],'Status bar':['on','off']})){
  const row=add(el,'label',key)
  const select=add(row,'select','')
  for(const opt of options)select.add(new Option(opt,opt))
  select.value=localStorage[key]||options[0]
  select.onchange=()=>{localStorage[key]=select.value;styleUI()}
 }
 const toggles={notifications:'Windows notifications',tray:'Show tray icon',lowPower:'Disable GPU acceleration after restart',checkUpdates:'Check GitHub releases on launch'}
 if(sessionInfo.installed)toggles.startup='Start at Windows sign-in'
 for(const [key,label] of Object.entries(toggles)){
  const row=add(el,'label',label)
  const box=add(row,'input','')
  box.type='checkbox';box.checked=!!sessionInfo.settings[key]
  box.onchange=async()=>{sessionInfo.settings=await request('preferences',{[key]:box.checked})}
 }
}
function finder(){
 const el=popup('Find records and commands')
 const input=add(el,'input','')
 input.placeholder='Search invoices, people, products and tools'
 const results=add(el,'div','')
 const choices=[...pages,'New invoice','New product','New client','Preferences','Labels','Hardware','Calculator','Guide'].map(n=>[display(n),()=>dispatch(n)])
 for(const i of db.invoices)choices.push([i.number+' · '+i.client+' · '+i.description,()=>{go('Invoices');$('#search').value=i.number;render()}])
 for(const c of db.clients)choices.push(['Client · '+c,()=>go('Clients')])
 for(const n in schemas)for(const i of records(n))choices.push([n+' · '+(i.title||i.description)+' '+(i.sku||''),()=>{query='';go(n);query=i.title||i.description;showPage()}])
 function draw(){
  results.replaceChildren()
  for(const [name,fn] of choices.filter(([s])=>s.toLowerCase().includes(input.value.toLowerCase())).slice(0,50))action(results,name,()=>{utility.close();fn()})
  if(!results.children.length)add(results,'p','No results')
 }
 input.oninput=draw
 input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click()}
 draw();input.focus()
}
function initialize(state){
 sessionInfo=state;db=state.data
 undo=[];redo=[];tabs.clear();tabs.add('Overview')
 $('#search').value='';filter.value='All'
 $('#connection').textContent='Local database · '+(state.online?'Network available':'Offline')+' · v'+state.version
 notice(state.backupError?'Backup failed':'Saved locally · Revision '+state.rev)
 render();go('Overview')
}
function acceptImport(data){
 if(!data||!window.validExtras(data))throw Error('Invalid records')
 delete data.cloudBaseline
 if(!Array.isArray(data.clients)||!Array.isArray(data.invoices))throw Error('Invalid backup')
 const el=popup('Review backup')
 add(el,'h2',data.business||'Untitled business')
 add(el,'p',data.clients.length+' clients · '+data.invoices.length+' invoices')
 add(el,'p','Restore as a new local business. Existing records will stay intact. The restored copy has no cloud connection.')
 action(el,'Restore a separate copy',async()=>{
   try{initialize(await request('restoreCopy',data));utility.close();notice('Backup restored as a new workspace')}
   catch{alert('Invalid backup. No records were replaced.')}
 },true)
}
async function dispatch(command){
 try{
  if(command==='stale'){notice('Newer version available · Reload to update');return}
  if(command==='backupError'){notice('Backup failed · Check storage');return}
  if($('dialog').open){if(command==='Save')$('form').requestSubmit();return}
  if(utility.open)utility.close()
  if(pages.includes(command))return go(command)
  switch(command){
   case 'Sidebar':case 'Toolbar':case 'Status bar':localStorage[command]=localStorage[command]==='off'?'on':'off';styleUI();return
   case 'Theme':localStorage.scheme=document.body.classList.contains('dark')?'light':'dark';styleUI();return
   case 'Save':notice('Edits save when submitted. Reopen the business to refresh.');return
   case 'Reset layout':
    for(const key of ['Toolbar','Sidebar','Status bar','width','density','size'])localStorage.removeItem(key)
    $('aside').style.removeProperty('width');styleUI();tabs.clear();tabs.add('Overview');go('Overview');return
   case 'Sync':{
    const el=popup('Sync with the website')
    add(el,'p','Sign in first. This requires the BlizFlow hosted connector. Only contacts and eligible single-item invoices can transfer. Nothing uploads until you confirm the account.')
    action(el,'Sign in',()=>request('online'))
    action(el,'Review connection',async()=>{
     const btn=el.querySelector('button:last-child');btn.disabled=true
     try{
       const result=await request('sync',sessionInfo.rev)
       initialize(result.state)
       el.replaceChildren()
       add(el,'p','Sync completed. Skipped records: '+result.conflicts.length)
       result.conflicts.forEach(c=>add(el,'p',c))
     }catch{add(el,'p','Sync cancelled or unavailable. Check sign-in, two-factor verification, connector deployment and business pairing. Reopen this business before retrying.')}
     finally{btn.disabled=false}
    },true)
    return
   }
   case 'Find':case 'find':return finder()
   case 'Preferences':return preferences()
   case 'New invoice':case 'New client':case 'New product':
    if(command==='New product'){go('Inventory');return editRecord('Inventory')}
    return $(command==='New invoice'?'#newInvoice':'#client').click()
   case 'New business':return edit('New business',[['name','Business name','text']],v=>{request('business',{create:v.name}).then(initialize);return true})
   case 'Switch business':{
    const el=popup('Switch business')
    const {list}=await request('load')
    for(const b of list)action(el,b.name,async()=>{initialize(await request('business',{id:b.id}));utility.close()})
    action(el,'New business',()=>dispatch('New business'),true);return
   }
   case 'Undo record change':case 'Redo record change':{
    const [from,to]=command.startsWith('Undo')?[undo,redo]:[redo,undo]
    if(!from.length)return notice('No more changes in this session')
    const current=db
    if(save(from.at(-1),false)){from.pop();to.push(current)}
    return
   }
   case 'print':case 'Print':{
    const copy=(page==='Invoices'?$('#invoices'):panel).cloneNode(true)
    copy.querySelectorAll('button,input,select').forEach(b=>b.remove())
    $('article').replaceChildren(copy);window.print();return
   }
   case 'Export':go('Reports');return
   case 'Backup':if(await request('backup'))notice('Encrypted backup saved');return
   case 'Restore':{const data=await request('restore');if(data)acceptImport(data);return}
   case 'Split workspace':if(!await request('split'))alert('Split view needs at least 1800 logical pixels of screen width.');return
   case 'Hardware':case 'Labels':case 'Calculator':case 'Guide':return go(command)
   case 'About':add(popup('BlizFlow Desktop'),'p','Version '+sessionInfo.version+' · © 2026 Subhan Haider · MIT. Third-party licenses are included with the release.');return
   case 'Check for updates':{
    const el=popup('Release check')
    el.textContent='Checking GitHub…'
    try{el.textContent=await request('updates')}catch{el.textContent='Unable to check releases.'}
    action(el,'View releases',()=>request('releases'));return
   }
  }
 }catch(e){alert('Cannot complete operation. '+e.message)}
}
async function start(){
 window.desktop.onCommand(dispatch)
 const state=await request('load')
 styleUI()
 const side=$('aside')
 if(Number(localStorage.width)>0)side.style.width=Number(localStorage.width)+'px'
 side.addEventListener('pointerup',()=>{localStorage.width=side.offsetWidth})
 ;['File','Edit','View','Business','Tools','Settings','Window','Help'].forEach((label,i)=>action($('#menus'),label,()=>request('menu',i)))
 pages.forEach((name,i)=>{
  if([0,4,17].includes(i))add($('nav'),'small',i===0?'Core':i===4?'Business':'System')
  const button=action($('nav'),display(name),()=>go(name))
  button.title=display(name);button.dataset.page=name
  const image=document.createElement('img')
  image.alt='';image.src=icons[i]+'.svg';button.prepend(image)
 })
 window.refreshPage=showPage
 for(const [id,name] of Object.entries({switch:'Switch business',collapse:'Sidebar',find:'Find',theme:'Theme',alerts:'Alerts',backup:'Backup',restore:'Restore'}))$('#'+id).onclick=()=>dispatch(name)
 $('#account').onclick=()=>request('online')
 $('#folder').onclick=async()=>{if(await request('folder'))alert('Unable to open backup folder')}
 $('#quick').onclick=()=>{
  const el=popup('Create')
  for(const name of ['New invoice','New client','New product','New business'])action(el,name,()=>dispatch(name))
 }
 window.ondragover=e=>e.preventDefault()
 window.ondrop=async e=>{
  e.preventDefault()
  const file=e.dataTransfer.files[0]
  if(!file||!file.name.endsWith('.json')||file.size>16000000)return alert('Drop a BizFlow JSON backup here.')
  try{acceptImport(JSON.parse(await file.text()))}catch{alert('Invalid backup')}
 }
 $('#splash').hidden=true;$('main').hidden=false
 initialize(state)
 if(state.associated)return dispatch('Restore')
 if(!db.business){
  const el=popup('Welcome to BlizFlow')
  add(el,'p','Set up a local business to work offline. Local records are separate from your online account.')
  action(el,'Set up business',()=>{utility.close();$('#business').click()},true)
  action(el,'Sign in',()=>request('online'))
  action(el,'Register online',()=>request('online','register'))
  action(el,'Restore backup',()=>dispatch('Restore'))
 }else if(state.settings.checkUpdates)request('updates').then(notice).catch(()=>notice('Release check unavailable'))
}
window.addEventListener('unhandledrejection',()=>notice('Operation failed · Check your last change'))
start().catch(e=>{ $('#splash').hidden=false;$('#splash p').textContent='Could not open workspace. '+e.message;action($('#splash'),'Retry',()=>location.reload())})
