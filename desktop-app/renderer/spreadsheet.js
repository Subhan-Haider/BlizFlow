// The worker owns workbook construction and compression. The renderer alone
// creates the download, preserving Electron's native Save As flow.
let workbookJob = null;
function excel(name,head,rows){
 if(workbookJob){
   workbookJob.focus()
   return
 }
 const dialog=document.createElement('dialog')
 dialog.setAttribute('aria-label','Excel export')
 const title=add(dialog,'h2','Exporting '+name)
 const status=add(dialog,'p','Preparing spreadsheet…')
 status.setAttribute('role','status')
 const progress=add(dialog,'progress','')
 progress.setAttribute('aria-label','Rows prepared')
 progress.max=Math.max(1,rows.length)
 progress.value=0
 const controls=add(dialog,'div','')
 controls.className='actions'
 const cancel=add(controls,'button','Cancel')
 cancel.type='button'
 let worker
 function finish(){
   worker?.terminate()
   if(workbookJob===dialog)workbookJob=null
   dialog.close()
   dialog.remove()
 }
 function fail(){
   worker?.terminate()
   title.textContent='Excel export failed'
   status.textContent='Try fewer rows or check your data.'
   progress.remove()
   cancel.textContent='Close'
 }
 cancel.onclick=finish
 dialog.oncancel=e=>{e.preventDefault();finish()}
 document.body.append(dialog)
 dialog.showModal()
 workbookJob=dialog
 try{
   worker=new Worker('workbook.worker.js',{name:'BlizFlow spreadsheet'})
   worker.onerror=fail
   worker.onmessageerror=fail
   worker.onmessage=event=>{
     if(workbookJob!==dialog)return
     const message=event.data
     if(message.type==='progress'){
       progress.value=message.count
       status.textContent=message.count===rows.length?'Compressing workbook…':message.count+' of '+rows.length+' rows prepared'
       return
     }
     if(message.type!=='complete'||!(message.bytes instanceof ArrayBuffer))return fail()
     try{
       const objectUrl=URL.createObjectURL(new Blob([message.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
       const link=document.createElement('a')
       link.href=objectUrl
       link.download='BlizFlow-'+String(name).replace(/[^a-zA-Z0-9 _-]/g,'-').slice(0,64)+'-'+today()+'.xlsx'
       document.body.append(link)
       try{link.click()}finally{
         link.remove()
         setTimeout(()=>URL.revokeObjectURL(objectUrl),60000)
       }
       finish()
     }catch{fail()}
   }
   worker.postMessage({head,rows})
 }catch{fail()}
}
