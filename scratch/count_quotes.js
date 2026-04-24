
const fs = require('fs');
const content = fs.readFileSync('src/app/(app)/inventory/page.tsx', 'utf8');

let sq = 0, dq = 0, bt = 0;
for (let char of content) {
    if (char === "'") sq++;
    if (char === '"') dq++;
    if (char === '`') bt++;
}
console.log(`Single quotes: ${sq}`);
console.log(`Double quotes: ${dq}`);
console.log(`Backticks: ${bt}`);
