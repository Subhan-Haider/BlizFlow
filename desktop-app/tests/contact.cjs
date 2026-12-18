const sharp=require('sharp'),fs=require('node:fs')
async function main(width){
 const items=fs.readdirSync('build/screens').filter(n=>n.startsWith(width+'-')).sort()
 const grid=await Promise.all(items.map(async(name,i)=>({input:await sharp('build/screens/'+name).resize(356,242,{fit:'contain',background:'#bbc9cd'}).png().toBuffer(),left:(i%5)*360,top:Math.floor(i/5)*248})))
 await sharp({create:{width:1800,height:1240,channels:3,background:'#afbdc9'}}).composite(grid).png().toFile('build/'+width+'.png')
}
Promise.all([main(1360),main(900)])
