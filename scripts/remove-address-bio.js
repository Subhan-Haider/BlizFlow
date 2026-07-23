const fs = require('fs');
const path = require('path');

function replaceFileContent(filePath, replacerFunc) {
  const fullPath = path.join(__dirname, '..', filePath);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    let newContent = replacerFunc(content);
    if (content !== newContent) {
      fs.writeFileSync(fullPath, newContent);
      console.log(`Updated ${filePath}`);
    }
  }
}

replaceFileContent('src/app/(app)/settings/profile/page.tsx', (content) => {
  // Remove JSX block for Address and Bio
  // They are between <div className="space-y-3"> starting with <Label htmlFor="address"... and the end of bio.
  content = content.replace(/<div className="space-y-3">\s*<Label htmlFor="address"[\s\S]*?(?=<div className="pt-6 border-t)/, '');

  // Remove state variables
  content = content.replace(/const\s+\[address,\s*setAddress\]\s*=\s*useState[^;]+;/g, '');
  content = content.replace(/const\s+\[bio,\s*setBio\]\s*=\s*useState[^;]+;/g, '');

  // Remove from update payload
  content = content.replace(/address\s*,?\s*/g, '');
  content = content.replace(/bio\s*,?\s*/g, '');
  
  return content;
});

replaceFileContent('src/app/(app)/profile/page.tsx', (content) => {
    // Attempt to remove bio and address from public profile view
    content = content.replace(/<div[^>]*>\s*<Label htmlFor="address"[\s\S]*?<\/div>\s*<\/div>/g, '');
    content = content.replace(/<div[^>]*>\s*<Label htmlFor="bio"[\s\S]*?<\/div>\s*<\/div>/g, '');
    return content;
});

