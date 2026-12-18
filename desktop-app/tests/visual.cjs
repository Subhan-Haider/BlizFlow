const fs=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
const {Menu}=require('electron')
const pause=n=>new Promise(resolve=>setTimeout(resolve,n))
module.exports=async (win,run)=>{
 const wc=win.webContents;wc.setBackgroundThrottling(false)
 const root=path.resolve('build/screens')
 fs.mkdirSync(root,{recursive:true})
 const pages=await run("[...document.querySelectorAll('nav button')].map(b=>b.dataset.page)")
 const menu=Menu.getApplicationMenu()
 const others=['Guide','Hardware','Diagnostics','Labels','Calculator']
 const layouts=[]
 for(const [width,height,dark] of [[1360,880,false],[900,620,true]]){
  win.setContentSize(width,height)
  await run("localStorage.scheme='"+(dark?'dark':'light')+"';document.body.classList.toggle('dark',"+dark+");document.body.dataset.size='"+(dark?'large':'regular')+"'")
  await pause(150)
  for(const name of [...pages,...others]){
   if(others.includes(name))win.webContents.send('command',name)
   else await run("document.querySelector('nav [data-page="+JSON.stringify(name)+"]').click()")
   await run('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');await pause(others.includes(name)?400:170)
   const metrics=await run(`(()=>{
     const area=document.querySelector('main>section:not([hidden])')
     return {width:innerWidth,height:innerHeight,title:area.querySelector('h1')?.textContent,outer:document.documentElement.scrollWidth-innerWidth,content:area.scrollWidth-area.clientWidth,toolbar:document.querySelector('header').scrollWidth-document.querySelector('header').clientWidth}
   })()`)
   layouts.push({name,...metrics})
   assert(metrics.title,'Missing title for '+name)
   const shot=await wc.capturePage()
   fs.writeFileSync(path.join(root,width+'-'+name+'.png'),shot.toPNG())
  }
 }
 fs.writeFileSync(path.join(root,'results.json'),JSON.stringify(layouts,null,2))
 console.log('Page captures',layouts.length,'unexpected overflow',layouts.filter(m=>m.outer>1||m.toolbar>1||m.content>1))
 assert.equal(menu.items[0].label,'File')
 await run("document.querySelector('nav [data-page=Invoices]').click();document.querySelector('#newInvoice').click()")
 await pause(470)
 fs.writeFileSync(path.join(root,'dialog.png'),(await wc.capturePage()).toPNG())
 await run("document.querySelector('#cancel').click()")
 win.webContents.send('command','Preferences')
 await pause(480)
 fs.writeFileSync(path.join(root,'preferences.png'),(await wc.capturePage()).toPNG())
 await run("document.querySelector('#utility').close()")
}
