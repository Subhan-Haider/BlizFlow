const {app,dialog,nativeImage}=require('electron')
const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const path=require('node:path')
const chart=require('../main/chart.cjs')
app.on('window-all-closed',()=>{})
app.whenReady().then(async()=>{
 const canvas=require('echarts').init(null,null,{renderer:'svg',ssr:true,width:640,height:300})
 canvas.setOption({title:{text:'Business & sales'},xAxis:{type:'category',data:['January','February']},yAxis:{},series:{type:'line',data:[1,2]}})
 const svg=canvas.renderToSVGString({useViewBox:true})
 canvas.dispose()
 const owner={}
 dialog.showSaveDialog=async()=>({canceled:true})
 assert.deepEqual(await chart(owner,{action:'svg',svg}),{cancelled:true})
 dialog.showSaveDialog=async(_,opts)=>({filePath:path.resolve('build',opts.defaultPath)})
 for(const action of ['svg','png','pdf']){
  const {name}=await chart(owner,{action,svg})
  const data=await fs.readFile(path.resolve('build',name))
  if(action==='png')assert.deepEqual(nativeImage.createFromBuffer(data).getSize(),{width:1920,height:900})
  if(action==='pdf')assert.equal(data.subarray(0,4).toString(),'%PDF')
  if(action==='svg'){
   assert.match(data.toString(),/Business &amp; sales/)
   assert.match(data.toString(),/clipPath/)
   assert.doesNotMatch(data.toString(),/<style/)
  }
 }
 await assert.rejects(chart(owner,{action:'svg',svg:svg.replace('</svg>','<script/></svg>')}),/Unsupported chart element/)
 await assert.rejects(chart(owner,{action:'svg',svg:svg.replace('</svg>','<path fill="url(https:\/\/example.com)"/></svg>')}),/Unsupported chart paint/)
 // Verify the native print handoff, without sending a job to an installed printer.
 let options
 app.once('browser-window-created',(_,win)=>{
  win.webContents.print=(opts,callback)=>{options=opts;callback(false,'cancelled')}
 })
 const devices=require('../main/devices.cjs')
 owner.webContents={getPrintersAsync:async()=>[{name:'Test queue',isDefault:true},{name:'Microsoft Print to PDF'}]}
 dialog.showMessageBox=async()=>({response:1})
 assert.deepEqual(await devices(owner,{action:'print',chart:svg}),{cancelled:true})
 assert.equal(options.silent,true)
 assert.equal(options.deviceName,'Test queue')
 dialog.showMessageBox=async()=>({response:0})
 assert.deepEqual(await devices(owner,{action:'print',printer:'Test queue'}),{cancelled:true})
 await assert.rejects(devices(owner,{action:'print',printer:'Removed'}),/no longer available/)
 const target=path.resolve('build','direct-print.pdf')
 dialog.showSaveDialog=async()=>({filePath:target})
 await devices(owner,{action:'print',printer:'Microsoft Print to PDF',invoices:[{client:'Buyer',amount:1}]})
 assert.equal((await fs.readFile(target)).subarray(0,4).toString(),'%PDF')
 await assert.rejects(chart(owner,{action:'print',svg}),/Invalid chart/)
 assert.equal(options.printBackground,true)
 if(process.env.CHART_MATRIX){
  const source=await fs.readFile('renderer/chart-options.js','utf8')
  const {chartTypes,chartOptions}=require('node:vm').runInNewContext(source+';({chartTypes,chartOptions})')
  const data={labels:['2026-01-01','2026-01-02','2026-01-03'],series:[{name:'Paid',values:[10,12,30]},{name:'Unpaid',values:[4,7,8]}],unit:'USD'}
  for(const type of Object.keys(chartTypes)){
   const view=require('echarts').init(null,null,{renderer:'svg',ssr:true,width:640,height:300})
   view.setOption(chartOptions(type,data,{animate:false,period:'day'}))
   const source=view.renderToSVGString({useViewBox:true})
   view.dispose()
   for(const action of ['svg','png','pdf']){
    dialog.showSaveDialog=async()=>({filePath:path.resolve('build',type+'.'+action)})
    const {name}=await chart(owner,{action,svg:source})
    assert((await fs.stat(path.resolve('build',name))).size>500)
   }
   console.log('PASS',type)
  }
 }
 console.log('PASS native chart exports, cancel and validation')
}).then(()=>app.exit(0),error=>{console.error(error);app.exit(1)})
