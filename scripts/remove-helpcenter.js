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

// 1. sitemap.ts
replaceFileContent('src/app/sitemap.ts', (content) => {
  return content.replace(/\s*'\/help-center',?\n?/g, '\n');
});

// 2. api routes
['src/app/api/reset-password/route.ts', 'src/app/api/email/chat-notification/route.ts'].forEach(file => {
  replaceFileContent(file, (content) => {
    return content.replace(/<a href="[^"]*\/help-center">Help Center<\/a>/g, '');
  });
});

// 3. billing page
replaceFileContent('src/app/(app)/billing/page.tsx', (content) => {
  let newContent = content.replace(/href="\/help-center\/billing"/g, 'href="#"');
  return newContent.replace(/href="\/help-center\/contact"/g, 'href="#"');
});

// 4. admin content page
replaceFileContent('src/app/(app)/admin/content/page.tsx', (content) => {
  return content.replace(/href="\/help-center"/g, 'href="#"');
});
