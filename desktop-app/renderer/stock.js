// Compute inventory and document changes together, then commit one workspace revision.
function stockChange(products,moves,currency,reason){
 const deltas=new Map()
 for(const {sku,quantity} of moves){
  if(!Number.isSafeInteger(quantity))throw Error('Enter whole units.')
  deltas.set(sku,(deltas.get(sku)||0)+quantity)
 }
 const next=products.map(p=>{
  if(!deltas.has(p.sku))return p
  const delta=deltas.get(p.sku)
  deltas.delete(p.sku)
  if(currency&&p.currency!==currency)throw Error('Use '+p.currency+' for '+p.sku+'.')
  const stock=p.stock+delta
  if(!Number.isSafeInteger(stock)||stock<0||stock>999999999)throw Error(p.sku+' has '+p.stock+' units. Check the quantity.')
  if(!delta)return p
  const updated={...p,stock}
  if(reason)updated.adjustments=[{at:new Date().toISOString(),sku:p.sku,delta,reason},...(p.adjustments||[])]
  return updated
 })
 if(deltas.size)throw Error('Inventory item unavailable: '+[...deltas.keys()].join(', '))
 return next
}
function invoiceStock(data,bill){
 const totals=new Map()
 for(const line of bill.lines||[])if(line.sku){
  if(!Number.isSafeInteger(line.quantity)||line.quantity<1)throw Error('Enter a positive quantity.')
  totals.set(line.sku,(totals.get(line.sku)||0)+line.quantity)
 }
 if(!totals.size)return {...data,invoices:[bill,...data.invoices]}
 const stockMoves=Array.from(totals,([sku,quantity])=>({sku,quantity}))
 const Inventory=stockChange(data.Inventory||[],stockMoves.map(m=>({...m,quantity:-m.quantity})),bill.currency)
 return {...data,Inventory,invoices:[{...bill,stockMoves},...data.invoices]}
}
function recordStock(data,name,before,after){
 if(!['Orders','Expenses','Quotes'].includes(name)||(!before?.sku&&!after?.sku))return data
 const effect=row=>!row?.sku?0:name==='Expenses'?row.quantity:
  name==='Orders'&&['Shipped','Completed'].includes(row.stage)?-row.quantity:0
 const moves=[]
 if(before?.sku)moves.push({sku:before.sku,quantity:-effect(before)})
 if(after?.sku){
  if(!Number.isSafeInteger(after.quantity)||after.quantity<1)throw Error('Enter a positive whole quantity.')
  moves.push({sku:after.sku,quantity:effect(after)})
 }
 const current=after||before
 const reason=name+' · '+(current.title||current.description)+(after?' · '+(after.stage||after.date||''):' · removed')
 const Inventory=stockChange(data.Inventory||[],moves,null,reason)
 if(after?.sku&&Inventory.find(p=>p.sku===after.sku).currency!==after.currency)throw Error('Choose the product currency.')
 return {...data,Inventory}
}
function productPicker(parent,sku,selectProduct){
 const picker=add(add(parent,'label','Inventory product'),'select','')
 picker.className='sku-picker'
 picker.add(new Option('Custom item · no stock change',''))
 for(const p of db.Inventory||[])picker.add(new Option(p.sku+' · '+p.title+' · '+p.stock+' available · '+money(p),p.sku))
 if(sku&&!(db.Inventory||[]).some(p=>p.sku===sku))picker.add(new Option(sku+' · unavailable',sku))
 picker.value=sku||''
 picker.onchange=()=>selectProduct((db.Inventory||[]).find(p=>p.sku===picker.value))
 return picker
}
window.stockLinks={invoiceStock,productPicker}
