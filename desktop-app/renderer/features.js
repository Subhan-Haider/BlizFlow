import barcode from 'jsbarcode'
import QRCode from 'qrcode'
function special(){
 if(!['Hardware','Calculator','Labels','Alerts','History','Guide','Profit split'].includes(page))return false
 add(panel,'h1',display(page))
 const card=add(panel,'div','');card.className='panel'
 if(page==='Guide'){
  for(const [title,content] of [
    ['Start a business','Use the business selector above the sidebar. Changes save locally, including new invoice drafts. Use Settings for business details, invoice footer and preferences.'],
    ['Record a sale','Add inventory with a unique SKU. In Point of Sale scan a SKU and press Enter. Only record payments already received. Unmarking a payment does not return stock.'],
    ['Backups and migration','Backup saves an encrypted .blizflow file for the same Windows profile. Keep it outside this device. Restore accepts that file or an earlier BizFlow JSON backup. You can also drop a JSON backup here. Local and website data stay separate.'],
    ['Shortcuts','Ctrl+K search · Ctrl+N invoice · Ctrl+P print · Ctrl+Shift+B backup · Ctrl+Alt+Z undo record · Ctrl+Alt+Y redo record · Ctrl+Shift+N new window · F11 fullscreen.'],
    ['Recover changes','Activity retains up to 20 saved revisions. To load the latest changes from another window, reselect the business.']
  ]){add(card,'h2',title);add(card,'p',content)}
 }else if(page==='History'){
  request('history').then(rows=>{
   for(const {rev,at} of rows){
    const line=add(card,'div','');line.className='bar'
    add(line,'p','Revision '+rev+' · '+new Date(at).toLocaleString())
    if(rev!==sessionInfo.rev)action(line,'Recover',async()=>{
     if(confirm('Recover this revision as the current data?'))save(await request('previous',rev))
    })
   }
  })
 }else if(page==='Alerts'){
  const alerts=[...records('Inventory').filter(i=>i.stock<=i.threshold).map(i=>[i.title+' · '+i.stock+' in stock, threshold '+i.threshold,'Inventory']),
  ...db.invoices.filter(i=>status(i)==='Overdue').map(i=>[i.number+' · '+i.client+' · overdue '+money(i),'Invoices']),
  ...records('Tasks').filter(i=>i.stage!=='Done'&&i.due<=today()).map(i=>[i.title+' · due '+i.due,'Tasks'])]
  if(!alerts.length)add(card,'p','No overdue invoices, low stock or due tasks.')
  for(const [text,route] of alerts)action(card,text,()=>go(route))
 }else if(page==='Hardware'){
  add(card,'h2','Windows printers and displays')
  request('hardware').then(info=>{
   add(card,'p',info.printers.map(p=>p.name+(p.default?' (default)':'')).join(' · ')||'No printers reported by Windows.')
   add(card,'p',info.displays.map(d=>d.width+' × '+d.height).join(' · '))
   add(card,'p','Data directory · '+info.path)
  }).catch(()=>add(card,'p','Windows did not return device information.'))
  action(card,'Print test page',()=>{$('article').replaceChildren();add($('article'),'b','BlizFlow • Printer test');add($('article'),'p',today()+' — 0123456789');window.print()})
  add(card,'h2','Keyboard scanner test')
  const field=add(card,'input','');field.placeholder='Scan a code here'
  const out=add(card,'p','Focus the field, then scan. This checks text input only.')
  field.oninput=()=>out.textContent=field.value.length+' characters received'
 }else if(page==='Labels'){
  add(card,'p','Enter a product SKU for Code 128 or any text for QR.')
  const field=add(card,'input','');field.placeholder='Product code'
  const output=add(card,'div','')
  function generate(qr){
   output.replaceChildren()
   if(!field.value||field.value.length>180)return alert('Enter up to 180 characters.')
   const canvas=add(output,'canvas','')
   if(qr)QRCode.toCanvas(canvas,field.value,{width:230}).catch(()=>alert('Cannot encode text'))
   else try{barcode(canvas,field.value,{format:'CODE128'})}catch{output.replaceChildren();alert('Use a supported product code.')}
  }
  action(card,'Barcode',()=>generate(false));action(card,'QR code',()=>generate(true))
  action(card,'Print label',()=>{
   const c=output.querySelector('canvas');if(!c)return alert('Generate a label first.')
   const image=new Image();image.onload=()=>{$('article').replaceChildren(image);window.print()};image.src=c.toDataURL()
  })
 }else{
  const split=page==='Profit split'
  const a=add(card,'input',''),op=add(card,'select',''),b=add(card,'input','')
  a.type=b.type='number';a.placeholder=split?'Profit':'Value';b.placeholder=split?'Share %':'Value'
  for(const symbol of split?['%']:['+','−','×','÷'])op.add(new Option(symbol))
  const result=add(card,'b','')
  a.oninput=b.oninput=op.onchange=()=>{
   const x=a.valueAsNumber,y=b.valueAsNumber
   if(!Number.isFinite(x+y)||split&&(y<0||y>100)||op.value==='÷'&&!y){result.textContent='Check the values';return}
   const share=Math.round(x*y)
   result.textContent=split?'Share '+(share/100).toFixed(2)+' · Remainder '+((Math.round(x*100)-share)/100).toFixed(2):
    String(({'+':x+y,'−':x-y,'×':x*y,'÷':x/y})[op.value])
  }
 }
 return true
}
function chart(card){
 const codes=[...new Set(db.invoices.map(i=>i.currency))]
 if(!codes.length)return
 const line=add(card,'div','');line.className='bar'
 add(line,'h2','Revenue overview')
 const currency=add(line,'select','');currency.ariaLabel='Chart currency'
 for(const code of codes)currency.add(new Option(code))
 const plot=add(card,'div','');plot.className='plot'
 currency.onchange=()=>{
  plot.replaceChildren()
  const now=new Date()
  const months=Array.from({length:6},(_,i)=>{
    const date=new Date(now.getFullYear(),now.getMonth()-5+i,1)
    const month=date.toLocaleDateString('sv-SE').slice(0,7)
    const sum=db.invoices.filter(b=>b.paid&&b.currency===currency.value&&b.issued.startsWith(month)).reduce((n,i)=>n+Math.round(i.amount*100),0)
    return {month,sum}
  })
  for(const {month,sum} of months){
   const bar=action(plot,month,()=>{go('Invoices');$('#search').value=month;render()})
   bar.title='Paid invoices issued in '+month+' · '+currency.value+' '+(sum/100).toFixed(2)
   const meter=add(bar,'progress','');meter.max=Math.max(...months.map(m=>m.sum),1);meter.value=sum
   add(bar,'span',(sum/100).toFixed(2))
  }
 }
 currency.onchange()
}
