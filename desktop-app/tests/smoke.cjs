const {app, BrowserWindow, Menu, dialog}=require('electron')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=fs.mkdtempSync(path.join(app.getPath('temp'),'blizflow-test-'))
app.setPath('userData',dir)
app.setPath('sessionData',dir)
const fail=e=>{console.error(e);app.exit(1)}
setTimeout(()=>fail(Error('Timeout waiting for test workspace')),90000)
dialog.showErrorBox=(title,info)=>fail(Error(title+' '+info))
const root=process.env.TEST_ASAR?path.resolve(process.env.BLIZ_DIST||'dist','win-unpacked/resources/app.asar'):path.resolve('.')
const errors=[]
app.once('browser-window-created',(_,win)=>{
 win.show=()=>{};win.webContents.setBackgroundThrottling(false)
 const wc=win.webContents
 wc.on('console-message',msg=>{if(msg.level==='error'){errors.push(msg.message);console.error(msg.message)}})
 const run=code=>wc.executeJavaScript(code,true)
 async function ready(){
  for(let i=0;i<100;i++){
   if(await run("!!document.querySelector('nav button')"))return
   await new Promise(resolve=>setTimeout(resolve,40))
  }
  throw Error(await run('document.body.innerText.slice(0,300)'))
 }
 async function check(){
  await ready()
  assert.equal(await run('typeof require'),'undefined')
  assert.equal(Menu.getApplicationMenu().items.length,8)
  await run(`(()=>{
    window.alert=text=>{throw Error(text)}
    window.confirm=()=>true
    document.querySelector('#utility').close()
    window.choose=label=>{
      const b=[...document.querySelectorAll('button')].find(b=>b.textContent===label && b.offsetWidth)
      if(!b)throw Error('Missing '+label+' on '+document.body.innerText.slice(0,220))
      b.click()
    }
    const submit=values=>{
      const f=document.querySelector('form')
      for(const [k,v] of Object.entries(values)){
        const input=f.querySelector('[name="'+k+'"]')
        if(!input)throw Error('Missing input '+k)
        input.value=v
        input.dispatchEvent(new Event('input',{bubbles:true}))
      }
      f.requestSubmit()
      if(f.closest('dialog').open)throw Error('Invalid form '+f.innerText)
    }
    choose('Invoices')
    document.getElementById('business').click();submit({business:'Studio'})
    document.getElementById('client').click();submit({client:'Alex'})
    document.getElementById('newInvoice').click();submit({description:'Drawing',amount:'42.50'})
    choose('Mark paid')
    choose('Inventory');choose('+ product');submit({title:'Paper',sku:'A123',stock:6,amount:'3.50'})
    choose('Point of Sale');choose('Sell');submit({quantity:2})
    choose('Quotes');choose('+ quote');submit({description:'Design',amount:54,currency:'USD'})
    choose('Invoice')
    choose('Expenses');choose('+ expense');submit({title:'Ink',amount:'4.50'})
    choose('Reports')
    if(!document.querySelector('#module').innerText.includes('45'))throw Error('report')
    for(const el of document.querySelectorAll('nav button'))el.click()
    choose('Dashboard')
  })()`)
  await run("document.querySelector('nav [data-page=Overview]').click()")
  const state=await run("window.desktop.request('load')")
  assert.equal(state.data.Inventory[0].stock,4)
  assert.equal(state.data.invoices.length,3)
  assert.equal(state.data.invoices[1].amount,7)
  assert.equal(state.data.invoices[0].paid,false)
  assert.equal(state.data.invoices[2].paid,true)
  assert.equal(state.data.invoices[2].amount,42.5)
  assert((await run("desktop.write('save',{rev:0,data:db})")).error.includes('Conflict'))
  const file=path.join(dir,'report.xlsx')
  const download=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Excel timeout')),5000)
   wc.session.once('will-download',(_,item)=>{
    item.setSavePath(file)
    item.once('done',(_,state)=>{clearTimeout(timer);resolve(state)})
   })
  })
  await run("choose('Reports');choose('Excel')")
  assert.equal(await download,'completed')
  assert.equal(fs.readFileSync(file).subarray(0,2).toString(),'PK')
  await run("choose('Invoices');window.print=()=>{};document.querySelector('#invoices tbody tr:last-child td button:last-child').click()")
  const invoice=path.join(dir,'invoice.pdf')
  dialog.showSaveDialog=async()=>({canceled:false,filePath:invoice})
  for(let i=0;i<100&&!await run("document.querySelector('#utility canvas')?.dataset.ready");i++)await new Promise(r=>setTimeout(r,100))
  assert(await run("document.querySelector('#utility canvas')?.dataset.ready"),await run("document.querySelector('#utility').innerText"))
  assert(await run("document.querySelector('#utility').open && document.querySelector('#utility canvas').getBoundingClientRect().height>0"))
  await run(`(()=>{
    const printer=document.querySelector('.print-settings select')
    printer.value=[...printer.options].find(opt=>opt.value==='Microsoft Print to PDF')?.value||''
    printer.dispatchEvent(new Event('change',{bubbles:true}))
  })()`)
  assert.equal(await run("document.querySelector('.print-settings .device-actions button:nth-child(2)').hidden"),true)
  await run("document.querySelector('#utility').getAnimations().forEach(a=>a.finish())")
  win.setSize(1220,850)
  await new Promise(r=>setTimeout(r,650))
  fs.writeFileSync(path.resolve('build/print-layout.png'),(await wc.capturePage()).toPNG())
  fs.writeFileSync(path.resolve('build/invoice-preview.png'),Buffer.from(await run("document.querySelector('#utility canvas').toDataURL().split(',')[1]"),'base64'))
  await run("[...document.querySelectorAll('#utility button')].find(b=>b.textContent==='Save PDF…').click()")
  for(let i=0;i<100&&(!fs.existsSync(invoice)||fs.statSync(invoice).size<4);i++)await new Promise(r=>setTimeout(r,50))
  assert.equal(fs.readFileSync(invoice).subarray(0,4).toString(),'%PDF')
  for(let i=0;i<100&&await run("document.querySelector('#utility').open");i++)await new Promise(r=>setTimeout(r,50))
  await run("choose('Print filtered')")
  async function waitProof(){
   for(let i=0;i<150;i++){
    if(await run("!!document.querySelector('.print-proof canvas[data-ready]')"))return
    await new Promise(r=>setTimeout(r,60))
   }
   throw Error(await run("document.querySelector('#utility').innerText"))
  }
  await waitProof()
  assert.match(await run("document.querySelector('.print-proof').innerText"),/Page 1 of 3/)
  await run("choose('Next')")
  await waitProof()
  assert.match(await run("document.querySelector('.print-proof').innerText"),/Page 2 of 3/)
  await run("choose('Previous')")
  await waitProof()
  await run("(()=>{const s=document.querySelectorAll('.print-settings select')[2];s.value='landscape';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
  await waitProof()
  assert(await run("(()=>{const c=document.querySelector('.print-proof canvas');return c.width>c.height})()"))
  await run("document.querySelector('#utility').close();document.querySelector('nav [data-page=Overview]').click()")
  console.log('PASS invoice print preview, multi-page navigation and landscape')
  await require('./chart-ui.cjs')(win,run,dir)
  await wc.loadURL(wc.getURL())
  await ready()
  assert.equal((await run("desktop.request('load')")).data.invoices.length,3)
  await new Promise(resolve=>setTimeout(resolve,350))
  fs.writeFileSync(path.resolve('build/dashboard.png'),(await wc.capturePage()).toPNG())
  if(process.env.VISUAL)await require('./visual.cjs')(win,run)
  await run("document.querySelector('nav [data-page=Overview]').click()")
  await run("document.querySelector('nav [data-page=\"Profit split\"]').click()")
  assert.equal(await run(`(()=>{
   const [profit,share]=document.querySelectorAll('.tool-grid input')
   profit.value='250';share.value='40';share.dispatchEvent(new Event('input'))
   return document.querySelector('.tool-output strong').textContent
  })()`),Number(100).toLocaleString(undefined,{minimumFractionDigits:2}))
  win.webContents.send('command','Labels')
  for(let i=0;i<60&&!await run("!!document.querySelector('[data-tool=Labels]')");i++)await new Promise(r=>setTimeout(r,50))
  await run("document.querySelector('.tool-grid input').value='SKU123';document.querySelector('.tool-grid .bar button').click()")
  assert(await run("document.querySelector('.tool-output canvas').width>0"))
  await run("document.querySelector('.tool-grid .bar button:nth-child(2)').click()")
  assert(await run("document.querySelector('.tool-output canvas').width===230"))
  await run("document.querySelector('.tool-grid input').dispatchEvent(new Event('input'))")
  assert(await run("!document.querySelector('.tool-output canvas')"))
  const backup=path.join(dir,'recovery.blizflow')
  dialog.showSaveDialog=async()=>({canceled:false,filePath:backup})
  dialog.showOpenDialog=async()=>({canceled:false,filePaths:[backup]})
  assert(await run("desktop.request('backup')"))
  assert(!fs.readFileSync(backup).includes('Drawing'))
  const restored=await run("desktop.request('restore')")
  assert.equal(restored.invoices.length,3)
  const copy=await run("desktop.request('restoreCopy',"+JSON.stringify(restored)+")")
  assert.notEqual(copy.id,state.id)
  assert.equal(copy.list.length,2)
  const diagnostics=await run("desktop.request('devices',{action:'health'})")
  assert(!JSON.stringify(diagnostics).includes('Alex'))
  assert.deepEqual(errors,[])
  console.log('PASS isolated SQLite, navigation, sales, inventory, invoices, quotes, expenses, reports, Excel, PDF, restart')
  app.exit(0)
 }
 wc.once('did-finish-load',()=>check().catch(fail))
})
require(path.join(root,'main','index.cjs'))
