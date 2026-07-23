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
  /<div className="flex items-center justify-between">[\s\S]*?<Label>Enable AI Features<\/Label>[\s\S]*?<\/div>\s*<\/div>/g,
  ''
);

// 2. remote-settings/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/remote-settings/page.tsx'),
  /<div className="flex items-center justify-between">[\s\S]*?<Label>AI Features<\/Label>[\s\S]*?<\/div>\s*<\/div>/g,
  ''
);

// 3. no-code-builder/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/no-code-builder/page.tsx'),
  /\s*\{\s*id:\s*'ai',\s*label:\s*'AI Generator',\s*icon:\s*Sparkles\s*\},?\n?/g,
  ''
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/no-code-builder/page.tsx'),
  /\{\/\* AI Generator Tab \*\/\}\s*\{activeTab === 'ai' && \([\s\S]*?<\/Card>\s*\)\}/g,
  ''
);

// 4. free-subscription/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/free-subscription/page.tsx'),
  /\{\/\* AI Assistant \*\/\}\s*<div className="pt-4 border-t">[\s\S]*?<\/Select>\s*<\/div>\s*<\/div>/g,
  ''
);

// 5. features/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/features/page.tsx'),
  /\s*\{\s*id:\s*'ai',\s*title:\s*'AI Features',[\s\S]*?\]\s*\},?\n?/g,
  ''
);

// 6. feature-flags/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/feature-flags/page.tsx'),
  /\s*\{\s*id:\s*'ai-features',[\s\S]*?category:\s*'AI',[\s\S]*?\},?\n?/g,
  ''
);

// 7. env-editor/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/env-editor/page.tsx'),
  /\s*\{\s*id:\s*'ai',\s*name:\s*'AI Features',[^}]+\},?\n?/g,
  ''
);

// 8. cloud-storage/page.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/cloud-storage/page.tsx'),
  /\s*ai:\s*'BizFlow\/AI',?\n?/g,
  ''
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/admin/cloud-storage/page.tsx'),
  /<div className="flex items-center justify-between p-4 border rounded-lg">[\s\S]*?AI Data[\s\S]*?<\/div>\s*<\/div>/g,
  ''
);

console.log('Finished removing AI from admin');
