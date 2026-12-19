// Run from desktop-app after packaging the x64 desktop application.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {execFileSync}=require('node:child_process')
const test=process.argv.includes('--validate')
const [name,publisher,company]=test?['BlizFlow.LocalValidation','CN=LocalValidation','Local validation']:process.argv.slice(2)
if(!name||!publisher||!company||!/^[a-zA-Z0-9.-]{3,50}$/.test(name)||!publisher.startsWith('CN='))throw Error('Supply Partner Center package name, publisher and publisher display name')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const version=require('../package.json').version+'.0'
const root=path.resolve(process.env.BLIZFLOW_STORE_APP_DIR||'dist/win-unpacked')
const out=path.resolve(process.env.BLIZFLOW_STORE_OUTPUT_DIR||('dist/store-'+version))
const assets=path.join(out,'Assets')
const sdk=path.join(process.env['ProgramFiles(x86)'],'Windows Kits/10/bin')
const tool=fs.readdirSync(sdk).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(v=>path.join(sdk,v,'x64/makeappx.exe')).find(p=>fs.existsSync(p))
if(!tool||!fs.existsSync(path.join(root,'BlizFlow.exe')))throw Error('Windows SDK and packaged x64 build required')
const asar=require('@electron/asar')
const packaged=JSON.parse(asar.extractFile(path.join(root,'resources','app.asar'),'package.json').toString('utf8'))
if(packaged.version!==require('../package.json').version)throw Error('Packaged application version does not match the Store version')
async function pack(){
 fs.mkdirSync(assets,{recursive:true})
 for(const size of [44,50,150,300])await sharp('assets/mark.svg',{density:600}).resize(size,size).png().toFile(path.join(assets,'Logo'+size+'.png'))
 const manifest=path.join(out,'AppxManifest.xml')
 fs.writeFileSync(manifest,`<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10" xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10" xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities" IgnorableNamespaces="uap rescap">
 <Identity Name="${name}" Publisher="${escape(publisher)}" Version="${version}" ProcessorArchitecture="x64"/>
 <Properties><DisplayName>BlizFlow</DisplayName><PublisherDisplayName>${escape(company)}</PublisherDisplayName><Logo>Assets\\Logo50.png</Logo></Properties>
 <Resources><Resource Language="en-us"/></Resources>
 <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
 <Applications><Application Id="BlizFlow" Executable="App\\BlizFlow.exe" EntryPoint="Windows.FullTrustApplication">
 <uap:VisualElements DisplayName="BlizFlow" Description="Business invoicing, inventory and cash sales" BackgroundColor="transparent" Square150x150Logo="Assets\\Logo150.png" Square44x44Logo="Assets\\Logo44.png"/>
 <Extensions><uap:Extension Category="windows.fileTypeAssociation"><uap:FileTypeAssociation Name="blizflow"><uap:SupportedFileTypes><uap:FileType>.blizflow</uap:FileType></uap:SupportedFileTypes></uap:FileTypeAssociation></uap:Extension></Extensions>
 </Application></Applications>
 <Capabilities><rescap:Capability Name="runFullTrust"/></Capabilities>
</Package>`)
 const entries=['[Files]','"'+manifest+'" "AppxManifest.xml"']
 for(const [folder,prefix] of [[root,'App'],[assets,'Assets']]){
  for(const file of fs.readdirSync(folder,{recursive:true})){
   const src=path.join(folder,file)
   if(fs.statSync(src).isFile()&&!file.endsWith('elevate.exe'))entries.push('"'+src+'" "'+prefix+'\\'+file+'"')
  }
 }
 const map=path.join(out,'files.txt')
 fs.writeFileSync(map,entries.join('\r\n')+'\r\n')
 const dest=path.join(out,(test?'VALIDATION-ONLY':'BlizFlow-Desktop')+'-'+version+'.msix')
 execFileSync(tool,['pack','/o','/f',map,'/p',dest],{stdio:'inherit'})
 console.log(dest)
}
pack().catch(e=>{console.error(e.message);process.exitCode=1})
