const repository='https://github.com/Subhan-Haider/BlizFlow'
const endpoint='https://api.github.com/repos/Subhan-Haider/BlizFlow/releases/latest'

function parseVersion(value){
 const match=/^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(value))
 return match?match.slice(1).map(Number):null
}
function compareVersions(a,b){
 const x=parseVersion(a),y=parseVersion(b)
 if(!x||!y||[...x,...y].some(n=>!Number.isSafeInteger(n)))return null
 for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i])
 return 0
}
async function checkRelease(installed,fetcher=fetch){
 let response
 try{
  response=await fetcher(endpoint,{signal:AbortSignal.timeout(8000),redirect:'error',headers:{Accept:'application/vnd.github+json'}})
 }catch{return {status:'unavailable',installed,reason:'Could not reach GitHub. Check your connection and try again.'}}
 if(response.status===404)return {status:'no-release',installed}
 if(response.status===429||(response.status===403&&response.headers?.get('x-ratelimit-remaining')==='0'))
  return {status:'unavailable',installed,reason:'GitHub’s request limit was reached. Try again later.'}
 if(!response.ok)return {status:'unavailable',installed,reason:'GitHub returned an error. Try again later.'}
 try{
  const release=await response.json(),tag=typeof release.tag_name==='string'?release.tag_name.slice(0,100):''
  if(!tag||release.draft||release.prerelease)throw Error('Invalid stable release')
  const comparison=compareVersions(tag,installed)
  return {status:comparison===null?'unknown-version':comparison>0?'newer':comparison===0?'current':'ahead',installed,tag}
 }catch{return {status:'unavailable',installed,reason:'GitHub returned an invalid release response.'}}
}
module.exports={checkRelease,compareVersions,repository}
