const {app,BrowserWindow,session}=require('electron');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve('dist/desktop/win-unpacked/resources/app.asar');
app.whenReady().then(async()=>{
  const partition='test';
  session.fromPartition(partition).webRequest.onBeforeRequest((req,done)=>done({cancel:!req.url.startsWith('file:') && req.url !== 'about:blank'}));
  const win=new BrowserWindow({show:false,webPreferences:{partition,preload:path.join(root,'preload.js')}});
  const fs=require('node:fs');
  const directory=fs.mkdtempSync(path.join(app.getPath('temp'),'bizflow-check-'));
  require(path.join(root,'backups.js'))(directory,event=>event.sender===win.webContents && event.senderFrame.url.endsWith('#offline'));
  const run=code=>win.webContents.executeJavaScript(code);
  const load=async hash=>{await win.loadURL('about:blank');await win.loadFile(path.join(root,'workspace.html'),{hash});};
  await load('choose');
  assert(await run("!document.querySelector('#choose').hidden && typeof window.desktop.select==='function'"));
  await load('offline');
  await run(`(()=>{
    function fill(button,values){
      document.getElementById(button).click();
      for(const [key,value] of Object.entries(values)) document.querySelector('[name="'+key+'"]').value=value;
      document.querySelector('form').requestSubmit();
      if(document.querySelector('dialog').open)throw Error(button);
    }
    fill('business',{business:'Demo Studio'});
    fill('client',{client:'Test client'});
    fill('newInvoice',{description:'Drawing',amount:'42.50'});
    const click = label => [...document.querySelectorAll('button')].find(b=>b.textContent===label && b.offsetWidth).click();
    click('Invoices');
    document.querySelector('td button').click();
    const submit = values => {
      for(const [k,v] of Object.entries(values)) document.querySelector('[name="'+k+'"]').value=v;
      document.querySelector('form').requestSubmit();
      if(document.querySelector('dialog').open)throw Error('invalid form');
    };
    click('Inventory'); click('+ product'); submit({title:'Paper',sku:'A123',stock:6,amount:'3.50'});
    click('Point of sale'); click('Sell'); submit({quantity:2});
    click('Quotes'); click('+ quote'); submit({description:'Design',amount:54,currency:'USD'});
    window.confirm=()=>true; click('Invoice');
    click('Expenses'); click('+ expense'); submit({title:'Ink',amount:'4.50'});
    click('Reports');
    if(!document.querySelector('#module').innerText.includes('45'))throw Error('report');
    const stored=JSON.parse(localStorage.getItem('bizflow-v1'));
    if(!window.validExtras(stored)||stored.Inventory[0].stock!==4||stored.invoices.length!==3||stored.invoices[0].paid||stored.invoices[1].amount!==7)throw Error('records');
  })()`);
  await load('choose');
  await load('offline');
  await run("[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Invoices').click()");
  await run("window.desktop.snapshot(localStorage.getItem('bizflow-v1'))");
  const backup=path.join(directory,'Backups');
  const saved=JSON.parse(fs.readFileSync(path.join(backup,fs.readdirSync(backup)[0]),'utf8'));
  assert.equal(saved.invoices.length,3);
  const row=await run("document.querySelector('tbody').innerText");
  assert.match(row,/LOCAL-0001.*Test client.*Paid.*42.50/);
  await run("window.print=()=>{}; document.querySelector('tbody tr:last-child td button:last-child').click();");
  assert.match(await run("document.querySelector('article').textContent"), /Drawing/);
  const pdf=await win.webContents.printToPDF({});
  assert(pdf.length>500);
  const file=path.join(directory,'report.xlsx');
  const download=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Excel download timed out')),5000);
    win.webContents.session.once('will-download',(_,item)=>{
      item.setSavePath(file);
      item.once('done',(_,state)=>{clearTimeout(timer);resolve(state)});
    });
  });
  await run("[...document.querySelectorAll('nav button')].find(b=>b.textContent==='Reports').click();document.querySelector('#module button').click()");
  assert.equal(await download,'completed');
  assert.equal(fs.readFileSync(file).subarray(0,2).toString(),'PK');
  console.log('PASS Excel, backups, reports and invoices',row);
  app.exit(0);
}).catch(error=>{console.error(error);app.exit(1)});


