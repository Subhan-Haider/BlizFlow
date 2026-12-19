const crypto=require('node:crypto')

function safeName(value){
 if(typeof value!=='string')throw Error('Invalid update filename')
 let name
 try{name=decodeURIComponent(value)}catch{throw Error('Invalid update filename')}
 if(!/^[a-zA-Z0-9][a-zA-Z0-9._ -]*$/.test(name)||name.includes('..'))throw Error('Invalid update filename')
 return name
}
function verifyManifest(envelope,publicKey,info,platform,arch){
 if(!envelope||typeof envelope.payload!=='string'||envelope.payload.length>100000||typeof envelope.signature!=='string')throw Error('Invalid update signature')
 const payload=Buffer.from(envelope.payload,'base64')
 if(!crypto.verify(null,payload,publicKey,Buffer.from(envelope.signature,'base64')))throw Error('Update signature does not match')
 const manifest=JSON.parse(payload.toString('utf8'))
 if(manifest.version!==info.version||manifest.platform!==platform||manifest.arch!==arch||!Array.isArray(info.files)||!info.files.length||!Array.isArray(manifest.files))throw Error('Update manifest does not match this device')
 const allowed=new Map(manifest.files.map(f=>[safeName(f.name),f.sha512]))
 for(const file of info.files){
  const name=safeName(file.url)
  if(typeof file.sha512!=='string'||allowed.get(name)!==file.sha512)throw Error('Update file is not signed')
 }
 if(info.packages)throw Error('Unsupported update package')
 return true
}
module.exports={safeName,verifyManifest}
