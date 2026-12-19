function deviceGrid(parent,values){
 const list=add(parent,'dl','')
 list.className='device-grid'
 for(const [key,value] of Object.entries(values)){
  add(list,'dt',key)
  add(list,'dd',String(value))
 }
}
function deviceAction(parent,label,run,primary=false){
 const button=action(parent,label,async()=>{
  button.disabled=true
  try{await run()}catch{alert('Could not complete this operation. Check your printer, file location or available space.')}
  finally{button.disabled=false}
 },primary)
}
async function diagnostics(card){
 card.replaceChildren()
 add(card,'h2','System health')
 const area=add(card,'section','Reading local diagnostics…')
 const actions=add(card,'div','');actions.className='device-actions'
 deviceAction(actions,'Refresh',()=>diagnostics(card))
 deviceAction(actions,'Open data folder',async()=>{
  if(await request('devices',{action:'directory'}))throw Error()
 })
 deviceAction(actions,'Export JSON report',async()=>{
  const result=await request('devices',{action:'report'})
  if(result.name)notice('Saved '+result.name)
 },true)
 add(card,'p','Reports include only the technical fields shown here. Business records, names, identifiers, printer names and file paths are excluded.')
 try{
  const snapshot=await request('devices',{action:'health'})
  area.replaceChildren();deviceGrid(area,snapshot)
 }catch{area.textContent='Unable to read diagnostics. Try refreshing.'}
}
async function deviceForm(root,output){
async function deviceForm(root,output,invoices,chart){
 const area=add(root,'section','Getting printer preferences…')
 try{
  const {settings,printers,displays}=await request('devices',{action:'discover'})
  area.replaceChildren()
  const fields=add(area,'div','');fields.className='device-fields'
  const select=(label,options,current)=>{
   const el=add(add(fields,'label',label),'select','')
   for(const [value,text] of options)el.add(new Option(text,value))
   el.value=current
   if(el.selectedIndex<0)el.selectedIndex=0
   return el
  }
  const printer=select('Preferred printer',[['','System default'],...(printers||[]).map(p=>[p.name,p.label+(p.default?' (default)':'')])],settings.printer)
  const size=select('Paper size',['A4','Letter','Legal','A5'].map(s=>[s,s]),settings.size)
  const orientation=select('Orientation',[['portrait','Portrait'],['landscape','Landscape']],settings.landscape?'landscape':'portrait')
  const color=select('Printer output',[['color','Color'],['mono','Grayscale']],settings.color?'color':'mono')
  const background=select('Background graphics',[['on','Include'],['off','Omit']],settings.background?'on':'off')
  if(!printers?.length)add(area,'p',printers?'Windows reported no installed printers. PDF export remains available.':'Printer discovery failed. PDF export remains available.')
  else if(printer.value!==settings.printer)add(area,'p','Saved printer unavailable. Using system default.')
  const read=action=>request('devices',{action,printer:printer.value,size:size.value,landscape:orientation.value==='landscape',color:color.value==='color',background:background.value==='on'})
  const actions=add(area,'div','');actions.className='device-actions'
  const preferred=settings.printer||''
  const printer=select(output?'Destination':'Preferred printer',[['',output?'Save to PDF':'System default'],...(printers||[]).map(p=>[p.name,p.label+(p.default?' (default)':'')])],output?preferred:settings.printer)
  const size=select('Paper size',['A4','Letter','Legal','A5'].map(s=>[s,s]),settings.size)
  const orientation=select('Orientation',[['portrait','Portrait'],['landscape','Landscape']],(chart||settings.landscape)?'landscape':'portrait')
  const color=select('Printer output',[['color','Color'],['mono','Grayscale']],settings.color?'color':'mono')
  const background=select('Background graphics',[['on','Include'],['off','Omit']],settings.background?'on':'off')
  if(!printers?.length)add(area,'p',printers?'The system reported no installed printers. PDF export remains available.':'Printer discovery failed. PDF export remains available.')
  else if(settings.printer&&printer.value!==settings.printer)add(area,'p','Saved printer unavailable. Choose another destination.')
  const read=action=>request('devices',{action,chart:action==='save'?undefined:chart,invoices:action==='save'?undefined:invoices,printer:printer.value,size:size.value,landscape:orientation.value==='landscape',color:color.value==='color',background:background.value==='on'})
  const actions=add(area,'div','');actions.className='device-actions'
  if(output)documentPreview(area,fields,actions,read,[size,orientation,background])
  deviceAction(actions,'Save preferences',async()=>{await read('save');notice('Printer preferences saved')})
  async function printJob(mode){
   if(!output){
    const paper=$('article')
    paper.replaceChildren()
    add(paper,'b','BlizFlow Desktop')
    add(paper,'h1','Printer alignment test')
    add(paper,'p','ABCDEFGHIJKLMNOPQRSTUVWXYZ · 0123456789')
    add(paper,'hr','')
    add(paper,'p',size.value+' · '+orientation.value+' · '+today())
   }
   const result=await read(mode)
   if(!result.cancelled){
    if(output)utility.close()
    notice(result.name?'Saved '+result.name:'Print request submitted')
   }
  }
  if(output){
   deviceAction(actions,'Windows print…',()=>printJob('print'))
   deviceAction(actions,'Save PDF…',()=>printJob('pdf'),true)
   deviceAction(actions,'Print…',()=>printJob('print'),true)
   const print=actions.lastElementChild
   deviceAction(actions,'Save PDF…',()=>printJob('pdf'))
   const save=actions.lastElementChild
   function destination(){
    print.hidden=!printer.value||/Microsoft Print to PDF/i.test(printer.value)
    color.parentElement.hidden=print.hidden
    save.classList.toggle('primary',print.hidden)
   }
   printer.onchange=destination
   destination()
  }else{
   deviceAction(actions,'Test print…',()=>printJob('print'))
   deviceAction(actions,'Refresh devices',()=>devices(root))
   add(area,'h2','Connected displays')
   deviceGrid(area,Object.fromEntries(displays.map((d,i)=>['Display '+(i+1),d.width+' × '+d.height+' · '+Math.round(d.scale*100)+'%'])))
   add(area,'h2','Keyboard scanner test')
   const input=add(area,'input','')
   input.placeholder='Scan a product code'
   input.setAttribute('aria-label','Scanner test')
   const response=add(area,'p','Focus this field and scan. This test checks keyboard input only.')
   input.oninput=()=>response.textContent=input.value.length+' characters received'
  }
 }catch{area.textContent='Unable to load preferences. Close this view and try again.'}
}
function devices(card){
 card.replaceChildren()
 add(card,'h2','Printers and paper')
 add(card,'p','Windows confirms the final printer and supported paper sizes. Printer output color applies only to physical printing.')
 add(card,'p','Choose paper supported by your printer. Grayscale applies only to printed copies.')
 return deviceForm(card,false)
}
function printOptions(){
 if(!$('article').childElementCount)return notice('Prepare a document first')
 return deviceForm(popup('Print or save PDF'),true)
}

window.showOutput=printOptions
window.invoiceOutput=invoices=>deviceForm(popup('Print or save PDF'),true,invoices)
function documentPreview(area,fields,actions,read,settingsToWatch){
 area.className='print-layout'
 const settings=add(area,'div','')
 settings.className='print-settings'
 settings.append(fields,...area.querySelectorAll('p'),actions)
 const proof=add(area,'div','')
 proof.className='print-proof'
 const controls=add(proof,'div','')
 controls.className='device-actions'
 const prev=add(controls,'button','Previous')
 const label=add(controls,'span','')
 const next=add(controls,'button','Next')
 const canvas=add(proof,'canvas','')
 canvas.className='invoice-proof'
 let task,index,busy=false,closed=false
 function release(){
  if(utility.open&&canvas.isConnected)return
  utility.removeEventListener('close',release)
  closed=true;task?.destroy();canvas.width=0
 }
 utility.addEventListener('close',release)
 async function refresh(page){
  if(busy||closed)return
  busy=true
  prev.disabled=next.disabled=true
  for(const el of [...fields.querySelectorAll('select'),...actions.children])el.disabled=true
  delete canvas.dataset.ready
  canvas.hidden=true
  label.textContent='Preparing PDF…'
  try{
   if(!page){
    await task?.destroy()
    const modulePath='./pdf.min.mjs'
    const pdf=await import(modulePath)
    pdf.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs'
    const data=await read('preview')
    if(closed)return
    task=pdf.getDocument({data,isEvalSupported:false})
   }
   const doc=await task.promise
   index=page||1
   const sheet=await doc.getPage(index)
   const viewport=sheet.getViewport({scale:2})
   canvas.width=viewport.width
   canvas.height=viewport.height
   await sheet.render({canvas,viewport,intent:'print'}).promise
   canvas.hidden=false
   canvas.dataset.ready='true'
   label.textContent='Page '+index+' of '+doc.numPages
   prev.disabled=index===1
   next.disabled=index===doc.numPages
  }catch(error){
   if(!closed){label.textContent='Preview unavailable. Check the document and try again.';console.warn(error.message)}
  }finally{
   busy=false
   for(const el of [...fields.querySelectorAll('select'),...actions.children])el.disabled=false
  }
 }
 prev.onclick=()=>refresh(index-1)
 next.onclick=()=>refresh(index+1)
 fields.onchange=e=>{if(settingsToWatch.includes(e.target))refresh()}
 queueMicrotask(()=>refresh())
}
