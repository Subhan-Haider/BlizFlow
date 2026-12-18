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
 return deviceForm(card,false)
}
function printOptions(){
 if(!$('article').childElementCount)return notice('Prepare a document first')
 const el=popup('Print or save PDF')
 const preview=add(el,'details','')
 add(preview,'summary','Document preview')
 const copy=add(preview,'div','')
 copy.className='preview'
 for(const item of $('article').children)copy.append(item.cloneNode(true))
 const controls=add(el,'div','')
 return deviceForm(controls,true)
}

window.showOutput=printOptions
