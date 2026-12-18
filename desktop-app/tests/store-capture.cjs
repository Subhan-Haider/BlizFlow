// Capture the real desktop renderer using an isolated, synthetic workspace.
const {app}=require('electron')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'blizflow-store-capture-'))
app.setPath('userData',profile)
app.setPath('sessionData',profile)
const output=path.resolve(__dirname,'../store-assets/screenshots')
fs.mkdirSync(output,{recursive:true})
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const date=(months,day)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-months);return d.toISOString().slice(0,7)+'-'+String(day).padStart(2,'0')}
app.once('browser-window-created',(_,win)=>{
 win.show=()=>{}
 win.webContents.setBackgroundThrottling(false)
 win.setContentSize(1920,1080)
 win.webContents.setZoomFactor(1.15)
 const wc=win.webContents, run=code=>wc.executeJavaScript(code,true)
 async function ready(){
  for(let i=0;i<150;i++){
   if(await run("!!document.querySelector('nav button')"))return
   await pause(50)
  }
  throw Error('Workspace did not load')
 }
 wc.once('did-finish-load',async()=>{
  try{
   await ready()
   const state=await run("desktop.request('load')")
   const clients=['Cedar & Co.','Harbor Design','Juniper Works','Mosaic Studio','Pine Supply']
   const invoices=Array.from({length:24},(_,i)=>({
    number:'BF-'+String(i+1).padStart(4,'0'),business:'Northstar Studio',
    client:clients[i%clients.length],description:['Brand identity','Design services','Print production'][i%3],
    issued:date(5-Math.floor(i/4),i%4*5+3),due:date(5-Math.floor(i/4),i%4*5+8),
    currency:'USD',amount:[840,1250,460,1720,690,2150][i%6]+Math.floor(i/4)*95,paid:i<20
   }))
   const inventory=[
    ['A5 Notebook','NB-A5',36,8,12],['Desk Organizer','DS-01',24,6,28],
    ['Canvas Tote','CT-01',18,5,19],['Studio Print','SP-02',42,10,16],
    ['Pen Set','PS-01',7,8,9],['Planner','PL-01',28,6,22]
   ].map(([title,sku,stock,threshold,amount],i)=>({id:'p'+i,title,sku,stock,threshold,amount,currency:'USD'}))
   const expenses=Array.from({length:12},(_,i)=>({id:'e'+i,title:['Materials','Shipping','Workspace'][i%3],
    category:['Supplies','Delivery','Rent'][i%3],date:date(5-Math.floor(i/2),i%2*10+5),
    amount:[125,84,310,195,72,260][i%6],currency:'USD'}))
   const data={...state.data,business:'Northstar Studio',clients,invoices,Inventory:inventory,Expenses:expenses}
   const saved=await run('desktop.write("save",'+JSON.stringify({rev:state.rev,data})+')')
   if(saved.error)throw Error(saved.error)
   await wc.loadURL(wc.getURL())
   await ready()
   await run("localStorage.scheme='light';document.body.classList.remove('dark');document.body.classList.add('motion')")
   for(const [page,name] of [['Overview','01-Dashboard'],['Invoices','02-Invoices'],['Inventory','03-Inventory'],['Point of sale','04-Point-of-Sale'],['Reports','05-Reports']]){
    await run("document.querySelector('nav [data-page='+JSON.stringify("+JSON.stringify(page)+")+']').click()")
    if(page==='Point of sale'){
     await pause(300)
     await run("[...document.querySelectorAll('button')].find(b=>b.textContent==='Add'&&b.offsetWidth)?.click()")
    }
    if(page==='Overview'||page==='Reports'){
     let drawn=false
     for(let i=0;i<200;i++){
      if(await run("!!document.querySelector('.chart-plot svg')")){drawn=true;break}
      await pause(100)
     }
     if(!drawn)throw Error('Charts did not render on '+page+': '+await run("document.querySelector('.chart-plot')?.innerText"))
    }
    await pause(700)
    const shot=await wc.capturePage()
    const size=shot.getSize()
    fs.writeFileSync(path.join(output,name+'.png'),shot.toPNG())
    console.log(name,size.width+'x'+size.height)
   }
   app.exit(0)
  }catch(e){console.error(e);app.exit(1)}
  })
 })
setTimeout(()=>{console.error('Capture timeout');app.exit(1)},60000).unref()
require('../main/index.cjs')
