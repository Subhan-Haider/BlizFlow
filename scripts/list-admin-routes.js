const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/admin/page.tsx');
let content = fs.readFileSync(target, 'utf8');

const regex = /router\.push\('\/admin\/([^']+)'\)/g;
let matches;
const routes = [];

while ((matches = regex.exec(content)) !== null) {
  routes.push(matches[1]);
}

console.log(routes.join('\n'));
