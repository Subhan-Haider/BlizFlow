const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {randomUUID}=require('node:crypto')

// Desktop Entry Exec quoting has both string-value and argument escape rules.
function quoteExec(executable){
 if(!path.posix.isAbsolute(executable)||/[\0\r\n]/.test(executable))throw Error('Invalid application path')
 return '"'+executable.replace(/%/g,'%%').replace(/[\\"`$]/g,'\\$&').replace(/\\/g,'\\\\')+'"'
}
function setLinuxStartup(enabled,executable,env=process.env,home=os.homedir()){
 const config=env.XDG_CONFIG_HOME&&path.posix.isAbsolute(env.XDG_CONFIG_HOME)?env.XDG_CONFIG_HOME:path.join(home,'.config')
 const folder=path.join(config,'autostart'),file=path.join(folder,'com.subhanh.blizflow.desktop')
 if(!enabled){try{fs.unlinkSync(file)}catch(error){if(error.code!=='ENOENT')throw error}return}
 const entry='[Desktop Entry]\nType=Application\nName=BlizFlow\nExec='+quoteExec(executable)+'\nTerminal=false\n'
 fs.mkdirSync(folder,{recursive:true})
 const temporary=file+'.'+randomUUID()+'.tmp'
 try{fs.writeFileSync(temporary,entry,{flag:'wx',mode:0o644});fs.renameSync(temporary,file)}
 finally{try{fs.unlinkSync(temporary)}catch(error){if(error.code!=='ENOENT')throw error}}
}
module.exports={quoteExec,setLinuxStartup}
