import barcode from 'jsbarcode'
import QRCode from 'qrcode'
function special(){
 if(!['Hardware','Diagnostics','Calculator','Labels','Alerts','History','Guide','Profit split'].includes(page))return false
 add(panel,'h1',display(page))
 const card=add(panel,'div','');card.className='panel';card.dataset.tool=page
 if(page==='Guide'){
  for(const [title,content] of [
    ['Start a business','Use the business selector above the sidebar. Changes save locally, including new invoice drafts. Use Settings for business details, invoice footer and preferences.'],
    ['Record a sale','Add inventory with a unique SKU. In Point of Sale scan a SKU and press Enter. Only record payments already received. Unmarking a payment does not return stock.'],
    ['Backups and migration','Backup saves an encrypted .blizflow file for the same operating system user and key store. Keep a copy outside this device. Restore accepts that file or an earlier BizFlow JSON backup. You can also drop a JSON backup here. Local and website data stay separate.'],
    ['Shortcuts','Ctrl+K search · Ctrl+N invoice · Ctrl+P print · Ctrl+Shift+B backup · Ctrl+Alt+Z undo record · Ctrl+Alt+Y redo record · Ctrl+Shift+N new window · F11 fullscreen.'],
    ['Recover changes','Activity retains up to 20 saved revisions. To load the latest changes from another window, reselect the business.']
  ]){add(card,'h2',title);add(card,'p',content)}
 }else if(page==='History'){
  request('history').then(rows=>{
   add(card,'h2','Saved revisions')
   add(card,'p','Recover an earlier version of this workspace from the last 20 saves.')
   for(const {rev,at} of rows){
    const line=add(card,'div','');line.className='bar'
    add(line,'p','Revision '+rev+' · '+new Date(at).toLocaleString())
    if(rev===sessionInfo.rev)add(line,'strong','Current version')
    else action(line,'Recover',async()=>{
     if(confirm('Recover this revision as the current data?'))save(await request('previous',rev))
    })
   }
  })
 }else if(page==='Alerts'){
  const alerts=[...records('Inventory').filter(i=>i.stock<=i.threshold).map(i=>[i.title+' · '+i.stock+' in stock, threshold '+i.threshold,'Inventory']),
  ...db.invoices.filter(i=>status(i)==='Overdue').map(i=>[i.number+' · '+i.client+' · overdue '+money(i),'Invoices']),
  ...records('Tasks').filter(i=>i.stage!=='Done'&&i.due<=today()).map(i=>[i.title+' · due '+i.due,'Tasks'])]
  if(!alerts.length)emptyModule(card,'bell','You’re up to date','No overdue invoices, low stock or tasks due today.')
  else add(card,'h2','Needs attention · '+alerts.length)
  for(const [text,route] of alerts)action(card,text,()=>go(route))
 }else if(page==='Hardware'){
   devices(card)
 }else if(page==='Diagnostics'){
   diagnostics(card)
 }else if(page==='Labels'){
  card.classList.add('tool-grid')
  const form=add(card,'div','')
  add(form,'h2','Create a label')
  add(form,'p','Use a SKU for a barcode or enter text for a QR code.')
  const field=add(add(form,'label','Product code or text'),'input','')
  field.maxLength=180
  if(db.Inventory?.length){const select=productPicker(form,'',p=>{field.value=p?.sku||'';reset()});select.options[0].text='Enter a custom code'}
  const actions=add(form,'div','');actions.className='bar'
  const output=add(card,'div','');output.className='tool-output'
  function reset(){
   output.replaceChildren()
   emptyModule(output,'tags','Label preview','Generate a code to check it before printing.')
   print.disabled=true
  }
  async function generate(qr){
   if(!field.value.trim())return field.focus()
   reset()
   const canvas=document.createElement('canvas')
   try{
    if(qr)await QRCode.toCanvas(canvas,field.value,{width:230})
    else barcode(canvas,field.value,{format:'CODE128'})
    output.replaceChildren(canvas);print.disabled=false
   }catch{alert('Check the code or try a shorter value.')}
  }
  action(actions,'Barcode',()=>generate(false));action(actions,'QR code',()=>generate(true))
  field.oninput=reset
  const print=action(actions,'Print label',()=>{
   const c=output.querySelector('canvas');if(!c)return alert('Generate a label first.')
   const image=new Image();image.onload=()=>{$('article').replaceChildren(image);printOptions()};image.src=c.toDataURL()
  },true)
  reset()
 }else{
  const split=page==='Profit split'
  card.classList.add('tool-grid')
  const form=add(card,'div','')
  add(form,'h2',split?'Split a profit':'Calculate a value')
  add(form,'p',split?'Enter the total profit and the percentage to share.':'Choose an operation to calculate the result.')
  const number=label=>{
   const input=add(add(form,'label',label),'input','')
   input.type='number';input.step='any';input.placeholder='0.00'
   return input
  }
  const a=number(split?'Total profit':'First value')
  const op=add(add(form,'label','Operation'),'select','')
  op.parentElement.hidden=split
  for(const symbol of ['+','−','×','÷'])op.add(new Option(symbol))
  const b=number(split?'Share (%)':'Second value')
  const output=add(card,'div','');output.className='tool-output'
  output.setAttribute('aria-live','polite')
  add(output,'span',split?'Share amount':'Result')
  const result=add(output,'strong','—')
  const meter=add(output,'progress','');meter.max=100;meter.hidden=true
  const remaining=add(output,'p','')
  const format=n=>n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})
  function update(){
   const x=a.valueAsNumber,y=b.valueAsNumber
   result.textContent='—';remaining.textContent='';meter.hidden=true
   if(!a.value||!b.value)return
   if(!Number.isFinite(x+y)||split&&(y<0||y>100)||!split&&op.value==='÷'&&!y){
    remaining.textContent=split?'Enter a percentage from 0 to 100.':'Check the values and divisor.'
    return
   }
   if(split){
    const total=Math.round(x*100),share=Math.round(total*y/100)
    result.textContent=format(share/100)
    meter.hidden=false;meter.value=y
    remaining.textContent='Remaining · '+format((total-share)/100)
   }else result.textContent=String(({'+':x+y,'−':x-y,'×':x*y,'÷':x/y})[op.value])
  }
  a.oninput=b.oninput=op.onchange=update
  action(form,'Clear',()=>{a.value=b.value='';update();a.focus()})
 }
 return true
}
