const fs = require('node:fs')
const sharp = require('sharp')
const root='build/ui/'
fs.mkdirSync(root,{recursive:true})
async function build(){
 require('esbuild').buildSync({entryPoints:['../src/lib/utils/invoice-pdf.ts'],platform:'node',bundle:true,outfile:root+'invoice.cjs',define:{'process.env.NEXT_PUBLIC_APP_URL':'"https://blizflow.subhanh.com"'}})
 for(const file of ['pdf.min.mjs','pdf.worker.min.mjs'])fs.copyFileSync('node_modules/pdfjs-dist/build/'+file,root+file)
 fs.copyFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',root+'inter.woff2')
 const iconsDir='node_modules/lucide-static/icons/'
 for(const name of 'layout-dashboard file-text users chart-column receipt package shopping-cart handshake clipboard-list notebook-pen folder-kanban settings history bell monitor calculator tags book-open truck contact wallet list-checks panel-left sun-moon building-2 clock-3 circle-alert plus search arrow-up-right circle-help circle-dollar-sign percent chart-pie'.split(' ')){
 fs.copyFileSync(iconsDir+name+'.svg',root+name+'.svg')}
 const sizes=[16,24,32,48,64,128,256]
 const icons=await Promise.all(sizes.map(n=>sharp('assets/mark.svg',{density:320}).resize(n,n).png().toBuffer()))
 const header=Buffer.alloc(6+sizes.length*16)
 header[2]=1; header[4]=sizes.length
 let offset=header.length
 icons.forEach((data,i)=>{
  const p=6+16*i
  header[p]=header[p+1]=sizes[i]%256
  header[p+4]=1; header[p+6]=32
  header.writeUInt32LE(data.length,p+8)
  header.writeUInt32LE(offset,p+12); offset+=data.length
 })
 fs.writeFileSync('assets/blizflow.ico',Buffer.concat([header,...icons]))
 await sharp('assets/mark.svg',{density:320}).resize(1024,1024).png().toFile('assets/blizflow.png')
 fs.writeFileSync(root+'icon.png',icons.at(-1))
 for(const f of ['workspace.html','workspace.css','workspace.js']) fs.copyFileSync('renderer/'+f,root+f)
 for(const f of ['tabs','panels','devices','operations','preferences','charts','workspace-design'])fs.appendFileSync(root+'workspace.css','\n'+fs.readFileSync('renderer/'+f+'.css','utf8'))
 const result=require('esbuild').buildSync({stdin:{contents:['stock','tools','shell','features','cashier','reports','panels','devices','operations','preferences','spreadsheet','chart-data','chart-options','charts'].map(n=>fs.readFileSync('renderer/'+n+'.js','utf8')).join('\n'),resolveDir:process.cwd()},outfile:root+'desktop.bundle.js',metafile:true,bundle:true,minify:true,target:'chrome140',legalComments:'inline'})
 const charts=require('esbuild').buildSync({stdin:{contents:"export {init,getInstanceByDom} from 'echarts'",resolveDir:process.cwd()},format:'esm',bundle:true,minify:true,metafile:true,outfile:root+'charts.mjs',legalComments:'inline'})
 Object.assign(result.metafile.inputs,charts.metafile.inputs)
 const worker=require('esbuild').buildSync({entryPoints:['renderer/workbook.worker.js'],outfile:root+'workbook.worker.js',bundle:true,metafile:true,minify:true})
 Object.assign(result.metafile.inputs,worker.metafile.inputs)
 const pkgs=new Set(['pdfjs-dist','electron','@fontsource-variable/inter','lucide-static',...Object.keys(result.metafile.inputs).filter(f=>f.includes('node_modules/')).map(f=>f.split('node_modules/').pop().split('/').slice(0,f.split('node_modules/').pop().startsWith('@')?2:1).join('/'))])
 const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'))
 for(const [name,entry] of Object.entries(lock.packages))if(name.startsWith('node_modules/')&&!entry.dev&&!entry.optional)
  pkgs.add(name.split('node_modules/').pop())
 const notices=[]
 for(const pkg of pkgs){
   const dir='node_modules/'+pkg+'/'
   const {version,license}=JSON.parse(fs.readFileSync(dir+'package.json'))
   if(pkg==='echarts')for(const file of ['NOTICE','licenses/LICENSE-d3']){
     notices.push(fs.readFileSync(dir+file,'utf8').trim())
   }
   const licenseFile=fs.readdirSync(dir).find(f=>/^licen[sc]e(\.md|\.txt)?$/i.test(f))
   notices.push(pkg+' '+version+' '+license+'\n'+(licenseFile?fs.readFileSync(dir+licenseFile,'utf8'):'https://www.npmjs.com/package/'+pkg))
 }
 fs.writeFileSync('docs/Notices.txt',notices.join('\n\n'))
}
build().catch(e=>{console.error(e);process.exitCode=1})
