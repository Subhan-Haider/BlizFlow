const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/reports/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// 1. Remove the AI Summary button
content = content.replace(
  /\{!aiReportSummary && \(\s*<Button\s*onClick=\{handleGenerateReportSummary\}[\s\S]*?<\/Button>\s*\)\}/,
  ''
);

// 2. Remove the AI Report Summary card
content = content.replace(
  /\{\/\* AI Report Summary \*\/\}\s*\{aiReportSummary && \(\s*<Card[\s\S]*?<\/Card>\s*\)\}/,
  ''
);

fs.writeFileSync(target, content);
console.log('Removed AI sections from reports/page.tsx');
