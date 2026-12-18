const { DatabaseSync } = require('node:sqlite')
const { randomBytes, createCipheriv, createDecipheriv, randomUUID } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

function seal(key, text, context){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(Buffer.from(context))
 return Buffer.concat([iv,cipher.update(text,'utf8'),cipher.final(),cipher.getAuthTag()])
}
function unseal(key,bytes,context){
 const buf=Buffer.from(bytes)
 const cipher=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12))
 cipher.setAAD(Buffer.from(context))
 cipher.setAuthTag(buf.subarray(-16))
 return cipher.update(buf.subarray(12,-16),undefined,'utf8')+cipher.final('utf8')
}
function validate(d){
 const str=s=>typeof s==='string'&&s.length<=5000
 const valid=d&&str(d.business)&&Array.isArray(d.clients)&&d.clients.every(str)&&Array.isArray(d.invoices)&&
 d.invoices.every(i=>i&&[i.client,i.business,i.number,i.description,i.issued,i.due,i.currency].every(str)&&Number.isFinite(i.amount)&&i.amount>0&&typeof i.paid==='boolean')
 if(!valid||new Set(d.invoices.map(i=>i.number)).size!==d.invoices.length)throw Error('Invalid or duplicate invoice data')
 for(const [name,v] of Object.entries(d)){
  if(['business','note'].includes(name)&&str(v))continue
  if(!Array.isArray(v)||name==='__proto__')throw Error('Invalid collection')
 }
 const text=JSON.stringify(d)
 if(text.length>16000000) throw Error('Workspace size limit reached. Export a backup.')
 return text
}
function vault(dir,storage){
 fs.mkdirSync(dir,{recursive:true})
 if(!storage.isEncryptionAvailable())throw Error('Windows encryption unavailable')
 const sqlite=new DatabaseSync(path.join(dir,'business.sqlite'))
 sqlite.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS secret(id INTEGER PRIMARY KEY, value BLOB);
 CREATE TABLE IF NOT EXISTS versions(id TEXT, rev INTEGER, at INTEGER, payload BLOB, PRIMARY KEY(id,rev));
 CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY, payload BLOB);`)
 const secret=sqlite.prepare('SELECT value FROM secret WHERE id=1').get()
 const key=secret?Buffer.from(storage.decryptString(Buffer.from(secret.value)),'base64'):randomBytes(32)
 if(!secret)sqlite.prepare('INSERT INTO secret VALUES(1,?)').run(storage.encryptString(key.toString('base64')))
 const latest=sqlite.prepare('SELECT * FROM versions WHERE id=? ORDER BY rev DESC LIMIT 1')
 const folder=path.join(dir,'Backups')
 fs.mkdirSync(folder,{recursive:true})
 function read(id,rev){
  const row=rev?sqlite.prepare('SELECT * FROM versions WHERE id=? AND rev=?').get(id,rev):latest.get(id)
  if(!row)throw Error('Unknown workspace revision')
  const data=JSON.parse(unseal(key,row.payload,id+':'+row.rev))
  return {id,rev:row.rev,at:row.at,data}
 }
 function save(id,base,data){
  const text=validate(data)
  const prev=latest.get(id)
  if((prev?.rev??0)!==base) throw Error('Conflict. A newer version exists. Reload before saving.')
  const rev=base+1,at=Date.now()
  const payload=seal(key,text,id+':'+rev)
  sqlite.exec('BEGIN IMMEDIATE')
  try{
   sqlite.prepare('INSERT INTO versions VALUES(?,?,?,?)').run(id,rev,at,payload)
   sqlite.prepare('DELETE FROM versions WHERE id=? AND rev<=?').run(id,rev-20)
   sqlite.exec('COMMIT')
  }catch(err){sqlite.exec('ROLLBACK');throw err}
  return {rev,at}
 }
 function create(name){
  if(typeof name!=='string'||name.length>200)throw Error('Invalid business')
  const id=randomUUID()
  save(id,0,{business:name.trim(),clients:[],invoices:[]})
  return read(id)
 }
 function list(){
  return sqlite.prepare('SELECT id,MAX(at) AS at FROM versions GROUP BY id ORDER BY at DESC').all()
   .map(({id})=>({id,name:read(id).data.business || 'Untitled business'}))
 }
 function draft(id,value){
  if(!latest.get(id))throw Error('Unknown business')
  if(value===null)sqlite.prepare('DELETE FROM drafts WHERE id=?').run(id)
  else if(value!==undefined){
   const text=JSON.stringify(value)
   if(text.length>100000)throw Error('Draft too large')
   sqlite.prepare('INSERT OR REPLACE INTO drafts VALUES(?,?)').run(id,seal(key,text,'draft:'+id))
  }
  const row=sqlite.prepare('SELECT payload FROM drafts WHERE id=?').get(id)
  return row?JSON.parse(unseal(key,row.payload,'draft:'+id)):null
 }
 function backup(id){
  return storage.encryptString(validate(read(id).data))
 }
 function restore(buf){
  const data=JSON.parse(storage.decryptString(buf))
  validate(data)
  return data
 }
 async function rotate(){
  for(const {id} of list()){
   const file=path.join(folder,id+'-'+new Date().getDay()+'.blizflow')
   const tmp=file+'.'+randomUUID()+'.tmp'
   await fs.promises.writeFile(tmp,backup(id))
   await fs.promises.rename(tmp,file)
  }
 }
 return {read,save,create,list,draft,backup,restore,rotate,folder,
 history:id=>sqlite.prepare('SELECT rev,at FROM versions WHERE id=? ORDER BY rev DESC').all(id),
 close:()=>{key.fill(0);sqlite.close()}}
}
module.exports={vault,validate}
