const fs = require('fs');
const path = require('path');

const files = [
  'src/app/(app)/dashboard/page.tsx',
  'src/app/(app)/crm/page.tsx',
  'src/app/(app)/expenses/page.tsx',
  'src/app/(app)/inventory/page.tsx',
  'src/app/(app)/clients/page.tsx',
  'src/app/(app)/business/components/SmartInsightsTab.tsx',
  'src/app/(app)/business/components/PurchasesTab.tsx',
  'src/app/(app)/reports/page.tsx',
  'src/lib/utils/invoice-email.ts'
];

files.forEach(file => {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    
    // Check if file has 'use client' or "use client"
    if (content.includes("'use client'") || content.includes('"use client"')) {
      // Remove all instances of use client
      content = content.replace(/'use client';?\n?/g, '');
      content = content.replace(/"use client";?\n?/g, '');
      
      // Put one at the absolute top
      content = `'use client';\n` + content;
      
      fs.writeFileSync(target, content);
      console.log(`Fixed use client in ${file}`);
    }
  }
});
