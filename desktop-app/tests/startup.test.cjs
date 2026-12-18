const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {quoteExec,setLinuxStartup}=require('../main/startup.cjs')

test('Linux startup quotes desktop entry paths and rejects invalid paths',()=>{
 assert.equal(quoteExec('/opt/Bliz Flow/app'), '"/opt/Bliz Flow/app"')
 assert.match(quoteExec('/opt/100%/app'),/100%%/)
 assert.throws(()=>quoteExec('relative'))
 assert.throws(()=>quoteExec('/opt/app\nExec=other'))
})
test('Linux startup creates and removes only its own entry',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'blizflow-startup-'))
 try{
  const env={XDG_CONFIG_HOME:dir}
  // Windows paths are not XDG absolute paths, so use the explicit home fallback there.
  const config=process.platform==='win32'?path.join(dir,'.config'):dir
  const folder=path.join(config,'autostart')
  setLinuxStartup(true,'/opt/Bliz Flow/app',env,dir)
  const file=path.join(folder,'com.subhanh.blizflow.desktop')
  assert.match(fs.readFileSync(file,'utf8'),/Exec="\/opt\/Bliz Flow\/app"/)
  fs.writeFileSync(path.join(folder,'other.desktop'),'other')
  setLinuxStartup(false,'/opt/Bliz Flow/app',env,dir)
  assert.equal(fs.existsSync(file),false)
  assert.equal(fs.readFileSync(path.join(folder,'other.desktop'),'utf8'),'other')
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
