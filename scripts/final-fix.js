const fs = require('fs');
const path = require('path');

function replaceRegex(file, regex, replacement) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const newContent = content.replace(regex, replacement);
    if (content !== newContent) {
      fs.writeFileSync(target, newContent);
      console.log(`Updated ${file} (regex)`);
    }
  }
}

// 1. PurchasesTab.tsx
replaceRegex('src/app/(app)/business/components/PurchasesTab.tsx', 
  /const\s+generateSmartReplenishmentPlan\s*=\s*async\s*\(\s*m:\s*any\s*\)\s*=>\s*\{\};/g, 
  'const generateSmartReplenishmentPlan = async (...args: any[]) => null;'
);

// 2. invoice-email.ts
replaceRegex('src/lib/utils/invoice-email.ts', 
  /import\s*\{\s*generateAIEmailContent\s*\}\s*from\s*'@\/lib\/utils\/ai-email';\n?/g, 
  ''
);

