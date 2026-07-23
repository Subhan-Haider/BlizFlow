const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, '..', 'src', 'components', 'admin');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('Tab.tsx'));

files.forEach(file => {
  const targetPath = path.join(componentsDir, file);
  let content = fs.readFileSync(targetPath, 'utf8');

  // Strip checkSuperAdmin entirely
  let startIndex = content.indexOf('const checkSuperAdmin');
  if (startIndex !== -1) {
    let endIndex = content.indexOf('};\n', startIndex);
    if (endIndex !== -1) {
      content = content.substring(0, startIndex) + content.substring(endIndex + 3);
    }
  }

  // Remove `if (!isSuperAdmin)`
  startIndex = content.indexOf('if (!isSuperAdmin) {');
  if (startIndex !== -1) {
    let endIndex = content.indexOf('}\n', startIndex);
    if (endIndex !== -1) {
      // Find matching closing brace
      let bracketCount = 0;
      for (let i = startIndex; i < content.length; i++) {
        if (content[i] === '{') bracketCount++;
        if (content[i] === '}') {
          bracketCount--;
          if (bracketCount === 0) {
            endIndex = i;
            break;
          }
        }
      }
      content = content.substring(0, startIndex) + content.substring(endIndex + 1);
    }
  }

  fs.writeFileSync(targetPath, content);
  console.log(`Fixed ${file}`);
});
