const fs = require('fs');
const path = require('path');

const file = 'src/app/(app)/business/components/PurchasesTab.tsx';
const target = path.join(__dirname, '..', file);
if (fs.existsSync(target)) {
  let content = fs.readFileSync(target, 'utf8');

  // Add dummy stub at top
  const dummyCode = `
const generateSmartReplenishmentPlan = async (m: any) => {};
`;
  const parts = content.split(/(import\s+.*?;\n)/);
  let lastImportIdx = 0;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].startsWith('import ')) {
      lastImportIdx = i;
    }
  }
  parts[lastImportIdx] += `\n${dummyCode}\n`;
  content = parts.join('');

  // Remove handleGeneratePlan exact block
  const startPattern = '  const handleGeneratePlan = async () => {';
  const endPattern = '  };';
  const startIdx = content.indexOf(startPattern);
  if (startIdx !== -1) {
    const endIdx = content.indexOf(endPattern, startIdx);
    if (endIdx !== -1) {
      const toReplace = content.substring(startIdx, endIdx + endPattern.length);
      content = content.replace(toReplace, 'const handleGeneratePlan = async () => {};');
    }
  }

  // Remove ai-insights import
  content = content.replace(/import\s*\{\s*generateSmartReplenishmentPlan[^;]*;\n?/g, '');
  
  // Remove button
  content = content.replace(/<Button[^>]*onClick=\{handleGeneratePlan\}[^>]*>[\s\S]*?<\/Button>/g, '');

  fs.writeFileSync(target, content);
  console.log(`Updated PurchasesTab`);
}
