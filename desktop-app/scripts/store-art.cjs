// Original Store artwork using the existing BlizFlow mark.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.resolve(__dirname,'..'),out=path.join(root,'store-assets','artwork')
fs.mkdirSync(out,{recursive:true})
const mark=fs.readFileSync(path.join(root,'assets','mark.svg'),'utf8').match(/<rect[\s\S]*?<\/svg>/)[0].replace('</svg>','')
function artwork(w,h){
 const portrait=h>w, cx=w/2, markSize=portrait?300:220
 const markY=portrait?540:220, titleY=markY+markSize+(portrait?150:110)
 const bands=Array.from({length:13},(_,i)=>{
  const y=h*.70+i*19
  return `<path d="M-100 ${y} C ${w*.28} ${y-h*.22}, ${w*.60} ${y+h*.18}, ${w+100} ${y-h*.14}" />`
 }).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
 <defs>
  <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#103831"/><stop offset=".58" stop-color="#065846"/><stop offset="1" stop-color="#08765c"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#36b68c" stop-opacity=".42"/><stop offset="1" stop-color="#36b68c" stop-opacity="0"/></radialGradient>
 </defs>
 <rect width="${w}" height="${h}" fill="url(#bg)"/>
 <ellipse cx="${cx}" cy="${markY+markSize/2}" rx="${w*.55}" ry="${h*.4}" fill="url(#glow)"/>
 <g fill="none" stroke="#9be7cd" stroke-opacity=".20" stroke-width="2">${bands}</g>
 <svg x="${cx-markSize/2}" y="${markY}" width="${markSize}" height="${markSize}" viewBox="0 0 100 100">${mark}</svg>
 <g text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">
  <text x="${cx}" y="${titleY}" fill="#fff" font-weight="700" font-size="${portrait?150:110}" letter-spacing="-4">BlizFlow</text>
  <text x="${cx}" y="${titleY+(portrait?75:60)}" fill="#c2ecdc" font-size="${portrait?42:32}" letter-spacing="2">Business workspace</text>
 </g>
 </svg>`
}
Promise.all([[1440,2160,'Poster'],[1080,1080,'Box']].map(async([w,h,name])=>{
 await sharp(Buffer.from(artwork(w,h))).png().toFile(path.join(out,name+'.png'))
 console.log(name,w+'x'+h)
})).catch(e=>{console.error(e);process.exitCode=1})
