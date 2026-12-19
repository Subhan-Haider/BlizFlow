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

const pinned = new Set(['Overview'])
let pendingPage, draggingTab
const validTab = name => pages.includes(name) || ['Diagnostics','Labels','Calculator','Hardware','Guide'].includes(name)
const layoutKey = () => 'tabs-v1-' + sessionInfo.id

function loadTabs() {
 let previous
 try { previous = JSON.parse(localStorage.getItem(layoutKey())) } catch {}
 tabs.clear()
 pinned.clear()
 tabs.add('Overview')
 pinned.add('Overview')
 if(Array.isArray(previous?.tabs)) for(const name of previous.tabs) if(validTab(name)) tabs.add(name)
 if(Array.isArray(previous?.pins)) for(const name of previous.pins) if(tabs.has(name)) pinned.add(name)
 return tabs.has(previous?.page) ? previous.page : 'Overview'
}

function tabOrder(){
 return [...tabs].sort((a,b)=>Number(pinned.has(b))-Number(pinned.has(a)))
}
function focusTab(name){
 if(page!==name) go(name)
 $('#tabs [aria-selected=true]')?.focus()
}
function moveTab(name,index){
 const order=tabOrder()
 if(name==='Overview'||index<1||index>=order.length||pinned.has(order[index])!==pinned.has(name))return
 order.splice(order.indexOf(name),1)
 order.splice(index,0,name)
 tabs.clear()
 order.forEach(item=>tabs.add(item))
 chromeUI()
 focusTab(page)
}
function removeTab(name){
 if(pinned.has(name))return
 const order=tabOrder()
 const index=order.indexOf(name)
 tabs.delete(name)
 if(page===name) go(order[index+1]||order[index-1])
 else chromeUI()
 focusTab(page)
}
function tabMenu(name){
 const options=popup(display(name))
 const choice=(label,run)=>action(options,label,()=>{utility.close();run()})
 if(name!=='Overview')choice(pinned.has(name)?'Unpin tab':'Pin tab',()=>{
  if(pinned.has(name))pinned.delete(name)
  else pinned.add(name)
  chromeUI()
  focusTab(page)
 })
 choice('Open in new window',()=>request('detach',name))
 choice('Close other tabs',()=>{
  for(const n of tabs) if(!pinned.has(n)&&n!==name)tabs.delete(n)
  chromeUI()
  focusTab(name)
 })
 if(!pinned.has(name))choice('Close tab',()=>removeTab(name))
 add(options,'p','Drag to reorder within a group, or use Alt + Left and Alt + Right.')
}
function tabKeys(e,name){
 const order=tabOrder(), index=order.indexOf(name)
 const offset=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(offset){
  if(e.altKey)moveTab(name,index+offset)
  else focusTab(order[(index+offset+order.length)%order.length])
 }else if(e.key==='Home')focusTab(order[0])
 else if(e.key==='End')focusTab(order.at(-1))
 else if(e.key==='Delete')removeTab(name)
 else if(e.key==='F10'&&e.shiftKey)tabMenu(name)
 else return
 e.preventDefault()
}
function renderTabs(){
 const bar=$('#tabs')
 tabs.add(page)
 const order=tabOrder()
 localStorage.setItem(layoutKey(),JSON.stringify({tabs:order,pins:[...pinned],page}))
 const strip=document.createElement('div')
 strip.className='tab-strip'
 strip.setAttribute('role','tablist')
 strip.setAttribute('aria-label','Business workspace')
 const scroll=bar.querySelector('.tab-strip')?.scrollLeft||0
 bar.replaceChildren(strip)
 for(const name of order){
  const current=page===name
  const tab=action(strip,display(name),()=>focusTab(name))
  tab.id='tab-'+name.replaceAll(' ','-')
  tab.setAttribute('role','tab')
  tab.setAttribute('aria-selected',String(current))
  tab.setAttribute('aria-controls',name==='Invoices'?'invoices':'module')
  if(current){
   const content=name==='Invoices'?$('#invoices'):panel
   content.setAttribute('role','tabpanel')
   content.setAttribute('aria-labelledby',tab.id)
   content.tabIndex=0
  }
  tab.tabIndex=current?0:-1
  tab.classList.toggle('active',current)
  tab.classList.toggle('pinned',pinned.has(name))
  tab.title=display(name)+(pinned.has(name)?' · Pinned':'')+' · Right-click for tab options'
  tab.onkeydown=e=>tabKeys(e,name)
  tab.oncontextmenu=e=>{e.preventDefault();tabMenu(name)}
  tab.ondblclick=()=>request('detach',name)
  tab.draggable=name!=='Overview'
  tab.ondragstart=e=>{
   draggingTab=name
   e.dataTransfer.effectAllowed='move'
   e.dataTransfer.setData('application/x-blizflow-tab',name)
  }
  tab.ondragend=()=>{draggingTab=null}
  tab.ondragover=e=>{
   if(draggingTab&&name!=='Overview'&&pinned.has(name)===pinned.has(draggingTab)){
    e.preventDefault()
    tab.classList.add('drop')
   }
  }
  tab.ondragleave=()=>tab.classList.remove('drop')
  tab.ondrop=e=>{
   if(!draggingTab)return
   e.stopPropagation()
   e.preventDefault()
   tab.classList.remove('drop')
   const dragged=draggingTab
   draggingTab=null
   moveTab(dragged,order.indexOf(name))
  }
  if(!pinned.has(name)){
   const close=action(strip,'×',()=>removeTab(name))
   close.tabIndex=-1
   close.title='Close '+display(name)
   close.setAttribute('aria-label',close.title)
   close.className='tab-close'
  }
 }
 const open=action(bar,'Tabs ('+order.length+')',()=>{
  const el=popup('Open tabs')
  for(const name of order){
   const line=add(el,'div','')
   line.className='tab-row'
   action(line,display(name),()=>{utility.close();focusTab(name)})
   const opts=action(line,'Options',()=>tabMenu(name))
   opts.setAttribute('aria-label','Options for '+display(name))
  }
 })
 open.className='tab-overflow'
 open.setAttribute('aria-haspopup','dialog')
 strip.scrollLeft=scroll
 strip.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'})
}

function layoutPreset(name){
 const settings={
  Standard:['on','on','on','comfortable','regular'],
  Focus:['off','on','off','comfortable','regular'],
  Ledger:['on','on','on','compact','regular'],
  Touch:['off','on','on','spacious','large']
 }[name]
 ;['Sidebar','Toolbar','Status bar','density','size'].forEach((k,i)=>localStorage[k]=settings[i])
 localStorage.removeItem('width')
 $('aside').style.removeProperty('width')
 styleUI()
}

function chromeUI(){
 $('#switch').textContent=db.business||'New business'
 $('#switch').title='Switch business · '+$('#switch').textContent
 $('#caption').textContent=display(page)+'   /   '+(db.business||'Local workspace')
 renderTabs()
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
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{styleUI();if(activeCharts.size)showPage()})
function preferences(){
 const el=popup('Preferences')
 const controls=add(el,'div','')
 controls.className='presets'
 for(const preset of ['Standard','Focus','Ledger','Touch'])action(controls,preset,()=>{layoutPreset(preset);preferences()})
 action(controls,'Reset layout',()=>dispatch('Reset layout'))
 for(const [key,options] of Object.entries({scheme:['system','light','dark','contrast'],accent:['green','blue'],density:['comfortable','compact','spacious'],size:['regular','large'],motion:['on','off'],Sidebar:['on','off'],Toolbar:['on','off'],'Status bar':['on','off']})){
  const row=add(el,'label',key)
  const select=add(row,'select','')
  for(const opt of options)select.add(new Option(opt,opt))
  select.value=localStorage[key]||options[0]
  select.onchange=()=>{localStorage[key]=select.value;styleUI()}
 }
 const toggles={notifications:'Desktop notifications',tray:'Show tray icon',lowPower:'Disable GPU acceleration after restart',checkUpdates:'Automatically download verified updates'}
 if(sessionInfo.installed)toggles.startup='Start at sign-in'
 for(const [key,label] of Object.entries(toggles)){
  const row=add(el,'label',label)
  const box=add(row,'input','')
  box.type='checkbox';box.checked=key==='checkUpdates'?sessionInfo.settings[key]!==false:!!sessionInfo.settings[key]
  box.onchange=async()=>{sessionInfo.settings=await request('preferences',{[key]:box.checked})}
 }
}
function finder(){
 const el=popup('Find records and commands')
 const input=add(el,'input','')
 input.placeholder='Search invoices, people, products and tools'
 const results=add(el,'div','')
 const choices=[...pages,'New invoice','New product','New client','Preferences','Labels','Hardware','Calculator','Guide','Diagnostics','Reset layout'].map(n=>[display(n),()=>dispatch(n)])
 for(const i of db.invoices)choices.push([i.number+' · '+i.client+' · '+i.description+' '+(i.stockMoves||[]).map(m=>m.sku).join(' '),()=>{go('Invoices');$('#search').value=i.number;filter.value='All';currencyChoice.value='All';render()}])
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
 undo=[];redo=[];const restored=loadTabs()
 $('#search').value='';filter.value='All';currencyChoice.value='All'
 $('#connection').textContent='Local database · '+(state.online?'Network available':'Offline')+' · v'+state.version
 notice(state.backupError?'Backup failed':'Saved locally · Revision '+state.rev)
 render();go(pendingPage||restored);pendingPage=null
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
  if(command==='stale'){
   if(['Reports','Overview'].includes(page)&&!document.querySelector('dialog[open]')){
    const fresh=await request('load')
    if(fresh.id===sessionInfo.id&&fresh.rev>sessionInfo.rev&&['Reports','Overview'].includes(page)&&!document.querySelector('dialog[open]')){pendingPage=page;initialize(fresh);return}
   }
   notice('Newer version available · Reload to update');return}
  if(command==='backupError'){notice('Backup failed · Check storage');return}
  if(command==='updateReady'){notice('Update ready · Restart to install');return}
  if($('dialog').open){if(command==='Save')$('form').requestSubmit();return}
  if(utility.open)utility.close()
  if(pages.includes(command))return go(command)
  switch(command){
   case 'Sidebar':case 'Toolbar':case 'Status bar':localStorage[command]=localStorage[command]==='off'?'on':'off';styleUI();return
   case 'Theme':localStorage.scheme=document.body.classList.contains('dark')?'light':'dark';styleUI();if(activeCharts.size)showPage();return
   case 'Save':notice('Edits save when submitted. Reopen the business to refresh.');return
   case 'Reset layout':
    layoutPreset('Standard');localStorage.removeItem(layoutKey());loadTabs();go('Overview');return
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
    const list=await request('list')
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
    if(page==='Invoices')return batch.click()
    const copy=panel.cloneNode(true)
    copy.querySelectorAll('button,input,select').forEach(b=>b.remove())
    $('article').replaceChildren(copy);printOptions();return
   }
   case 'Export':go('Reports');return
   case 'Backup':if(await request('backup'))notice('Encrypted backup saved');return
   case 'Restore':{const data=await request('restore');if(data)acceptImport(data);return}
   case 'Split workspace':if(!await request('split'))alert('Split view needs at least 1800 logical pixels of screen width.');return
   case 'Diagnostics':case 'Hardware':case 'Labels':case 'Calculator':case 'Guide':return go(command)
   case 'About':{
    const el=popup('BlizFlow Desktop')
    add(el,'p','Version '+sessionInfo.version+' · © 2026 Subhan Haider · MIT. Third-party licenses are included with the release.')
    const links=add(el,'div','');links.className='device-actions'
    action(links,'About Subhan Haider',()=>request('aboutWebsite'))
    action(links,'GitHub profile',()=>request('githubProfile'))
    return
   }
   case 'Check for updates':{
    const el=popup('Release check')
    const panel=add(el,'div','')
    function renderUpdate(result){
     if(!panel.isConnected)return
     panel.replaceChildren()
     const messages={
      'no-release':'No public desktop release has been published yet. Development builds may be available in GitHub Actions.',
      newer:'A newer release is available: '+result.tag,
      current:'Your installed version is up to date.',
      ahead:'Your installed version is newer than the latest public release.',
      'unknown-version':'Latest public release: '+result.tag+'. Its version could not be compared automatically.',
      unavailable:result.reason,unsupported:result.reason,
      idle:'Automatic updates are paused.',checking:'Checking GitHub…',
      downloading:'Downloading verified update '+result.version+' · '+(result.percent||0)+'%',
      downloaded:'Verified update '+result.version+' is ready. It will install when you restart or close BlizFlow.'
     }
     add(panel,'p',messages[result.status]||'Release status unavailable.')
     add(panel,'p','Installed version · '+result.installed)
     const actions=add(panel,'div','');actions.className='device-actions'
     if(result.status==='downloaded')action(actions,'Restart and install',()=>request('installUpdate'),true)
     if(result.status==='downloading'||result.status==='checking'){
      setTimeout(async()=>{if(panel.isConnected&&utility.open){try{renderUpdate(await request('updateStatus'))}catch{}}},1000)
     }else{
      action(actions,'View releases',()=>request('releases'))
      action(actions,'View build runs',()=>request('builds'))
      action(actions,'Check again',check)
     }
    }
    async function check(){
     panel.replaceChildren()
     add(panel,'p','Checking GitHub…')
     let result
     try{result=await request('updates')}catch{result={status:'unavailable',reason:'Could not check GitHub. Try again later.'}}
     renderUpdate(result)
    }
    await check();return
   }
  }
 }catch(e){alert('Cannot complete operation. '+e.message)}
}
async function start(){
 window.desktop.onCommand(command=>{
  if(!sessionInfo&&validTab(command)){pendingPage=command;return}
  dispatch(command)
 })
 window.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||!event.ctrlKey||document.querySelector('dialog[open]'))return
  event.preventDefault()
  const order=tabOrder()
  focusTab(order[(order.indexOf(page)+(event.shiftKey?-1:1)+order.length)%order.length])
 })
 const state=await request('load')
 const chart=await request('chartConfig')
 if(chart){chartSession.set(state.id+':Reports',chart);pendingPage='Reports'}
 styleUI()
 const side=$('aside')
 if(Number(localStorage.width)>0)side.style.width=Number(localStorage.width)+'px'
 side.addEventListener('pointerup',()=>{localStorage.width=side.offsetWidth})
 ;['File','Edit','View','Business','Tools','Settings','Window','Help'].forEach((label,i)=>action($('#menus'),label,()=>request('menu',i)))
 pages.forEach((name,i)=>{
  const groups={0:'Workspace',4:'Business',11:'Work management',16:'Administration'}
  if(groups[i])add($('nav'),'small',groups[i])
  const button=action($('nav'),display(name),()=>go(name))
  button.title=display(name);button.dataset.page=name;button.setAttribute('aria-label',display(name))
  const image=document.createElement('img')
  image.alt='';image.src=icons[i]+'.svg';button.prepend(image)
 })
 window.refreshPage=showPage
 chartShortcut($('#invoices>.bar'),'Invoices')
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
  if(draggingTab){draggingTab=null;return}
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
 }
}
window.addEventListener('unhandledrejection',()=>notice('Operation failed · Check your last change'))
start().catch(e=>{ $('#splash').hidden=false;$('#splash p').textContent='Could not open workspace. '+e.message;action($('#splash'),'Retry',()=>location.reload())})
