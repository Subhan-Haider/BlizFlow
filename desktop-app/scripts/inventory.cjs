const fs = require('fs')
const {files,routes,api}=JSON.parse(fs.readFileSync(process.argv[2]))
fs.writeFileSync('docs/Inventory.md',[
'# Source inventory','', 'Baseline 167c4e0 plus local changes before desktop-app. Automated file and import scan. Route presence does not certify access, implementation or parity.', '', '## Website routes','',
...routes.sort().map(r=>'- [ ] '+r+' — verify authenticated desktop parity'),
'', '## Server routes', '', ...api.map(([file,verbs])=>'- '+file+' '+verbs),
'', '## Project files', '',...files.map(([f,size])=>'- '+f+' ('+size+' bytes)')
].join('\n'))
