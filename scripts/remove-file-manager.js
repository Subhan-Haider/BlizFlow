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

// GlobalSearch.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/components/GlobalSearch.tsx'),
  /\s*\{\s*label:\s*'File Manager',[^}]+\},?\n?/g,
  ''
);

// permissionService.ts
replaceInFile(
  path.join(__dirname, '..', 'src/services/permissionService.ts'),
  /\s*\{\s*value:\s*'file_manager',[^}]+\},?\n?/g,
  ''
);

// featureManagementService.ts
replaceInFile(
  path.join(__dirname, '..', 'src/services/featureManagementService.ts'),
  /\s*\{\s*id:\s*'file_manager',[^}]+\},?\n?/g,
  ''
);

// layout.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/layout.tsx'),
  /\s*\{\s*href:\s*'\/file-manager',[^}]+\},?\n?/g,
  ''
);

// changelog/page.tsx (both)
const changelog1 = path.join(__dirname, '..', 'src/app/(app)/settings/changelog/page.tsx');
const changelog2 = path.join(__dirname, '..', 'src/app/(app)/changelog/page.tsx');

replaceInFile(changelog1, /\s*'Added File Manager',?\n?/g, '\n');
replaceInFile(changelog2, /\s*'Added File Manager',?\n?/g, '\n');

console.log('Finished removing File Manager references.');
