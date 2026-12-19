function unixArtifacts(version,platform,arch){
 if(!['linux','darwin'].includes(platform)||!['x64','arm64'].includes(arch))throw Error('Unsupported target')
 if(platform==='darwin')return ['dmg','zip'].map(ext=>`BlizFlow-${version}-mac-${arch}.${ext}`)
 // electron-builder expands the AppImage architecture differently from tar.gz.
 const imageArch=arch==='x64'?'x86_64':arch
 return [`BlizFlow-${version}-linux-${imageArch}.AppImage`,`BlizFlow-${version}-linux-${arch}.tar.gz`]
}
module.exports={unixArtifacts}
