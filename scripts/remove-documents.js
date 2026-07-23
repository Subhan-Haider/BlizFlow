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

// permissionService.ts
replaceInFile(
  path.join(__dirname, '..', 'src/services/permissionService.ts'),
  /\s*\{\s*value:\s*'documents',[^}]+\},?\n?/g,
  ''
);

// featureManagementService.ts
replaceInFile(
  path.join(__dirname, '..', 'src/services/featureManagementService.ts'),
  /\s*\{\s*id:\s*'documents',[^}]+\},?\n?/g,
  ''
);

// layout.tsx
replaceInFile(
  path.join(__dirname, '..', 'src/app/(app)/layout.tsx'),
  /\s*\{\s*href:\s*'\/documents',[^}]+\},?\n?/g,
  ''
);

console.log('Finished removing Documents references.');
