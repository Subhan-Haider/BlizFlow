const fs = require('fs');
const path = require('path');

const target1 = path.join(__dirname, '../src/app/(app)/settings/profile/page.tsx');
let content1 = fs.readFileSync(target1, 'utf8');

// Find the line that says:
// <div className="pt-6 border-t flex justify-end gap-4">
// and insert </div> before it.

content1 = content1.replace(
  /<div className="pt-6 border-t flex justify-end gap-4">/,
  '</div>\n                <div className="pt-6 border-t flex justify-end gap-4">'
);

fs.writeFileSync(target1, content1);
console.log('Fixed div in settings/profile/page.tsx');
