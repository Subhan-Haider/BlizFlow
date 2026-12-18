const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desktop',{
 request:(action,value)=>ipcRenderer.invoke('desktop',action,value),
 write:(action,value)=>ipcRenderer.sendSync('write',action,value),
 onCommand:fn=>ipcRenderer.on('command',(_event,command)=>fn(command))
})
