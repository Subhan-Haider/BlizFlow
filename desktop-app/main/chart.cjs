const {BrowserWindow,dialog}=require('electron')
const fs=require('node:fs/promises')
const path=require('node:path')
const pending=new WeakSet()

// Runs only in an ephemeral sandbox with no preload. Rebuild a static SVG from
// ECharts drawing primitives, excluding links, listeners and hover animations.
async function render(source,format){
 const ns='http://www.w3.org/2000/svg'
 const xml=new DOMParser().parseFromString(source,'image/svg+xml')
 const root=xml.documentElement
 const width=Number(root.getAttribute('width')),height=Number(root.getAttribute('height'))
 if(root.localName!=='svg'||![width,height].every(n=>n>=1&&n<=16384))throw Error('Invalid chart dimensions')
 const tags=new Set('svg g path text tspan rect circle ellipse line polyline polygon defs clipPath linearGradient radialGradient stop title desc'.split(' '))
 const attrs=new Set(('width height id viewBox d points x y x1 x2 y1 y2 dx dy rx ry cx cy r fx fy transform opacity fill-rule fill-opacity '+
  'stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit '+
  'dominant-baseline text-anchor font-size font-weight font-family font-style gradientUnits offset gradientTransform stop-opacity').split(' '))
 function copy(el,depth){
  if(depth>64||el.namespaceURI!==ns||!tags.has(el.localName))throw Error('Unsupported chart element')
  const result=document.createElementNS(ns,el.localName)
  for(const {name,value} of el.attributes){
   if(attrs.has(name))result.setAttribute(name,value)
   if(['fill','stroke','stop-color','clip-path'].includes(name)){
    if(!/^(?:url\(#[\w-]+\)|#[a-f0-9]{3,8}|[a-z]+|rgba?\([0-9.,% ]+\))$/i.test(value))throw Error('Unsupported chart paint')
    result.setAttribute(name,value)
   }
   if(name==='style'){
    for(const prop of ['font-family','font-size','font-weight','font-style','white-space']){
     result.style.setProperty(prop,el.style.getPropertyValue(prop))
    }
   }
  }
  for(const child of el.childNodes){
   if(child.nodeType===1&&child.localName!=='style')result.append(copy(child,depth+1))
   if(child.nodeType===3)result.append(child.textContent)
  }
  return result
 }
 const svg=new XMLSerializer().serializeToString(copy(root,0))
 if(format==='svg')return svg
 const image=new Image()
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 await image.decode()
 if(format==='png'){
  const canvas=document.createElement('canvas')
  const scale=Math.min(3,4096/Math.max(width,height))
  canvas.width=Math.max(1,Math.round(width*scale))
  canvas.height=Math.max(1,Math.round(height*scale))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/png').split(',')[1]
 }
 const css=document.createElement('style')
 css.textContent='@page{margin:12mm} body{margin:0}img{display:block;width:100%;height:98vh;object-fit:contain;print-color-adjust:exact}'
 document.head.append(css)
 document.body.append(image)
 return width>height
}

module.exports=async function chart(win,input,preferences){
 const {action,svg}=input||{}
 if((['print','preview'].includes(action)&&!preferences)||!['png','svg','pdf','print','preview'].includes(action)||typeof svg!=='string'||svg.length>16*1024*1024||/<!DOCTYPE/i.test(svg))throw Error('Invalid chart')
 if(pending.has(win))throw Error('Chart export already running')
 pending.add(win)
 let page
 try{
  let target
  if(action!=='print'&&action!=='preview'){
   const pick=await dialog.showSaveDialog(win,{defaultPath:'BlizFlow-Chart.'+action,filters:[{name:action.toUpperCase(),extensions:[action]}]})
   if(pick.canceled)return {cancelled:true}
   target=pick.filePath
   if(path.extname(target).toLowerCase()!=='.'+action)throw Error('Incorrect file extension')
  }
  page=new BrowserWindow({show:false,webPreferences:{partition:'chart-export',sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}})
  const wc=page.webContents
  wc.setWindowOpenHandler(()=>({action:'deny'}))
  const html='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'"><title>BlizFlow Chart</title>'
  await page.loadURL('data:text/html,'+encodeURIComponent(html))
  const output=await wc.executeJavaScript('('+render.toString()+')('+JSON.stringify(svg)+','+JSON.stringify(action)+')')
  const opts=preferences||{printBackground:true,pageSize:'A4',landscape:output===true}
  if(action==='preview')return await wc.printToPDF(opts)
  if(action==='print')return await new Promise((resolve,reject)=>wc.print(opts,(ok,reason)=>{
   if(ok)resolve({printed:true})
   else if(/cancel/i.test(reason))resolve({cancelled:true})
   else reject(Error('Printer unavailable'))
  }))
  const data=action==='pdf'?await wc.printToPDF(opts):Buffer.from(output,action==='png'?'base64':'utf8')
  await fs.writeFile(target,data)
  return {name:path.basename(target)}
 }finally{
  pending.delete(win)
  page?.destroy()
 }
}
