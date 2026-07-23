const fs = require('fs');
const path = require('path');

function replaceExact(file, startPattern, endPattern) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const startIdx = content.indexOf(startPattern);
    if (startIdx !== -1) {
      const endIdx = content.indexOf(endPattern, startIdx);
      if (endIdx !== -1) {
        const toReplace = content.substring(startIdx, endIdx + endPattern.length);
        content = content.replace(toReplace, '');
        fs.writeFileSync(target, content);
        console.log(`Updated ${file}`);
      }
    }
  }
}

// 1. Dashboard
replaceExact('src/app/(app)/dashboard/page.tsx', '  const handleGenerateAISummary = async () => {', '  };');

// 2. Inventory
replaceExact('src/app/(app)/inventory/page.tsx', '  const handleGenerateAISummary = async () => {', '  };');

// 3. Expenses
replaceExact('src/app/(app)/expenses/page.tsx', '  const handleGenerateAISummary = async () => {', '  };');

// 4. CRM
replaceExact('src/app/(app)/crm/page.tsx', '  const handleGenerateAISummary = async () => {', '  };');

// 5. Reports
replaceExact('src/app/(app)/reports/page.tsx', '  const handleGenerateReportSummary = async () => {', '  };');

// 6. Clients
replaceExact('src/app/(app)/clients/page.tsx', '  const handleGenerateClientNotes = async (client: any) => {', '  };');
replaceExact('src/app/(app)/clients/page.tsx', '  const handleGenerateEmailDraft = async () => {', '  };');
replaceExact('src/app/(app)/clients/page.tsx', 'onRegenerate={() => handleGenerateClientNotes(selectedClientForNotes)}', '');

// 7. SmartInsightsTab
replaceExact('src/app/(app)/business/components/SmartInsightsTab.tsx', '  const handleGenerateSalesForecast = async () => {', '  };');
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /const\s+handleGenerateInventoryHealth\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, ''); // Inventory health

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

replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /const\s+handleGenerateInventoryHealth\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?\}\s*\};\n/s, '');


