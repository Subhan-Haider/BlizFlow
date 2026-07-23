const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, regexStr, replacement) {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    const newContent = content.replace(regexStr, replacement);
    if (content !== newContent) {
      fs.writeFileSync(filePath, newContent);
      console.log(`Replaced in ${filePath}`);
    }
  }
}

// 1. settings/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/settings/page.tsx'),
  /<\!-- AI Features Switch -->[\s\S]*?<\/div>[\s\S]*?<\/div>[\s\S]*?<\/div>\s*<\/div>/, // Wait, maybe it's better to just search for the specific lines
  ''
);
