const {BrowserWindow}=require('electron')
const {generateInvoiceHTML}=require('../build/ui/invoice.cjs')

// Desktop stores calendar days, without a UTC offset.
const day=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value+'T00:00:00':value
function adapt(i){
 const subtotal=i.subtotal??i.amount
 const discountAmount=i.discountAmount??(i.discountCents||0)/100
 const lines=i.lines?.length?i.lines:[{description:i.description,quantity:1,price:subtotal}]
 return {...i,invoiceNumber:i.invoiceNumber??i.number,companyName:i.companyName??i.business,
  clientName:i.clientName??i.client,issueDate:i.issueDate??day(i.issued),dueDate:i.dueDate??day(i.due),
  lineItems:i.lineItems??lines.map(l=>({description:l.description,quantity:l.quantity,
   unitPrice:l.price,total:Math.round(l.price*100)*l.quantity/100})),
  subtotal,discountAmount,discountType:i.discountType??'percent',
  discountValue:Number(i.discountValue??i.discount??0),
  subtotalAfterDiscount:i.subtotalAfterDiscount??subtotal-discountAmount,
  taxRate:Number(i.taxRate??(i.lineItems?0:i.tax)??0),
  tax:i.lineItems?i.tax:(i.taxCents||0)/100,total:i.total??i.amount,
  logoUrl:i.logoUrl?.replace(/^https:\/\/blizflow\.subhanh\.com(?=\/api\/storage\/invoice-logos\/)/,'')}
}

async function prepare(items){
 if(!Array.isArray(items)||!items.length)throw Error('No invoices')
 const pages=[]
 for(const item of items)pages.push({html:await generateInvoiceHTML(adapt(item)),currency:item.currency})
 const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,
  nodeIntegration:false,partition:'invoice-print',backgroundThrottling:false}})
 try{
  const wc=win.webContents
  wc.setWindowOpenHandler(()=>({action:'deny'}))
  await win.loadURL('data:text/html,<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src %27none%27; style-src %27unsafe-inline%27; img-src data:; base-uri %27none%27">')
  // Keep the original print stylesheet. Isolate per-invoice colors in mixed batches.
  await wc.executeJavaScript('('+install.toString()+')('+JSON.stringify(pages)+')')
  return win
 }catch(e){win.destroy();throw e}
}
async function install(pages){
 const images=[]
 for(const [index,{html,currency}] of pages.entries()){
  const doc=new DOMParser().parseFromString(html,'text/html')
  // The web template hardcodes dollars. Preserve explicit desktop currency.
  if(currency!=='USD'&&/^[A-Z]{3}$/.test(currency)){
   for(const cell of doc.querySelectorAll('.items td:nth-child(n+3), .totals-table td:last-child')){
    cell.textContent=cell.textContent.replace('$',currency+' ')
   }
  }
  if(!index){
   document.head.append(doc.querySelector('style'))
   document.body.replaceChildren(...doc.body.childNodes)
   images.push(...document.images)
  }else{
   const holder=document.createElement('div')
   holder.style.breakBefore='page'
   document.body.append(holder)
   const root=holder.attachShadow({mode:'open'})
   root.append(doc.querySelector('style'),doc.body)
   images.push(...root.querySelectorAll('img'))
  }
 }
 await Promise.all([document.fonts.ready,...images.map(img=>img.decode())])
 return true
}
module.exports={adapt,prepare}
