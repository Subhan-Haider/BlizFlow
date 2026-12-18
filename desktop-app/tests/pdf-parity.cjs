// Run after scripts/build.cjs with electron tests/pdf-parity.cjs. Requires Poppler.
const {app,BrowserWindow}=require('electron')
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {execFileSync}=require('node:child_process')
const {prepare}=require('../main/invoice.cjs')
const out='build/comparison/'
fs.mkdirSync(out,{recursive:true})
const options={pageSize:'A4',printBackground:true}
async function render(win,id){
 const path=out+id
 fs.writeFileSync(path+'.pdf',await win.webContents.printToPDF(options))
 execFileSync('pdftoppm',['-png','-r','120',path+'.pdf',path],{windowsHide:true})
 win.destroy()
 return fs.readdirSync(out).filter(f=>f.startsWith(id+'-')&&f.endsWith('.png')).sort().map(f=>out+f)
}
async function check(){
 const source=require('esbuild').buildSync({entryPoints:['../src/lib/utils/invoice-pdf.ts'],bundle:true,write:false,globalName:'site'}).outputFiles[0].text
 const logoUrl='data:image/png;base64,'+fs.readFileSync('build/ui/icon.png').toString('base64')
 const all=[],references=[]
 for(const variant of ['default','sans','serif','mono','long']){
  const n=variant==='long'?80:2
  const details={companyAddress:'12 Park Road',customerEmail:'buyer@example.org',notes:'Payment due in 14 days.',status:'paid',
   ...(variant==='default'?{}:{logoUrl,invoiceDesign:{font:variant==='long'?'sans':variant,accent:'#593ac1',footer:'Thanks • Studio',showBranding:false}})}
  const web={...details,invoiceNumber:'INV-028',companyName:'Studio',clientName:'North & Co',issueDate:'2026-01-01T00:00:00',dueDate:'2026-01-15T00:00:00',
   lineItems:Array.from({length:n},(_,i)=>({description:'Service '+(i+1),quantity:2,unitPrice:25,total:50})),
   subtotal:n*50,discountType:'percent',discountValue:10,discountAmount:n*5,subtotalAfterDiscount:n*45,taxRate:10,tax:n*4.5,total:n*49.5}
  const local={...details,number:'INV-028',business:'Studio',client:'North & Co',issued:'2026-01-01',due:'2026-01-15',
   lines:web.lineItems.map(l=>({description:l.description,quantity:2,price:25})),subtotal:n*50,discount:10,discountCents:n*500,tax:10,taxCents:n*450,amount:n*49.5}
  const browser=new BrowserWindow({show:false})
  await browser.loadURL('about:blank')
  await browser.webContents.executeJavaScript(source+';site.generateInvoiceHTML('+JSON.stringify(web)+').then(async html=>{document.open();document.write(html);document.close();await Promise.all([document.fonts.ready,...Array.from(document.images,i=>i.decode())]);return true})')
  const left=await render(browser,variant+'Web'),right=await render(await prepare([local]),variant+'Desktop')
  assert.equal(left.length,right.length)
  if(n>2)assert(left.length>1)
  for(const [j,file] of left.entries()){
   const a=await sharp(file).raw().toBuffer(),b=await sharp(right[j]).raw().toBuffer()
   assert(a.equals(b),variant+' page '+(j+1))
  }
  await sharp({create:{width:840,height:595,channels:3,background:'white'}}).composite(await Promise.all([left[0],right[0]].map(async(f,i)=>({input:await sharp(f).resize(420).png().toBuffer(),left:i*420,top:0})))).png().toFile(out+variant+'.png')
  console.log(variant,left.length,'identical pages')
  if(n===2){all.push(local);references.push(left[0])}
 }
 const batch=await render(await prepare(all),'Batch')
 assert.equal(batch.length,all.length)
 for(const [i,f] of batch.entries()){
  const a=await sharp(f).raw().toBuffer(),b=await sharp(references[i]).raw().toBuffer()
  // Chromium's multipage glyph antialiasing can vary slightly from single-page PDFs.
  const delta=a.filter((v,j)=>v!==b[j]).length
  console.log('batch page',i+1,delta,'different channels of',a.length)
  assert.equal(a.length,b.length)
  assert(delta/a.length<0.00002)
 }
}
app.on('window-all-closed',()=>{})
app.whenReady().then(check).then(()=>app.exit(0),e=>{console.error(e);app.exit(1)})
