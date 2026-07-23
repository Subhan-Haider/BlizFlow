const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/admin/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// Remove System Logs card
const regex = /<Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick=\{\(\) => router\.push\('\/admin\/logs'\)\}>[\s\S]*?<\/Card>\n?/;
content = content.replace(regex, '');

fs.writeFileSync(target, content);
console.log('Removed System Logs link from admin page');
