const path = require('node:path')
const win = process.platform==='win32'
if(win)process.env.PATH=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0')+';'+process.env.PATH
const args=process.argv.slice(2)
const result=require('node:child_process').spawnSync(process.execPath,[require.resolve('electron-builder/cli.js'),...args,'--publish','never'],{stdio:'inherit'})
process.exitCode=result.status??1
