const fs = require('fs');
const path = require('path');

function wipeRegex(file, regex) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const newContent = content.replace(regex, '');
    if (content !== newContent) {
      fs.writeFileSync(target, newContent);
      console.log(`Updated ${file}`);
    }
  }
}

function stubFunction(file, funcName) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const regex = new RegExp(`const\\s+${funcName}\\s*=\\s*async\\s*\\([^)]*\\)\\s*=>\\s*\\{[\\s\\S]*?catch\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\}\\s*finally\\s*\\{[\\s\\S]*?\\}\\s*\\};\\n?`, 'g');
    let newContent = content.replace(regex, `const ${funcName} = async () => {};\n`);
    
    // Also try without finally
    const regex2 = new RegExp(`const\\s+${funcName}\\s*=\\s*async\\s*\\([^)]*\\)\\s*=>\\s*\\{[\\s\\S]*?catch\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*?\\}\\s*\\};\\n?`, 'g');
    newContent = newContent.replace(regex2, `const ${funcName} = async () => {};\n`);
    
    if (content !== newContent) {
      fs.writeFileSync(target, newContent);
      console.log(`Updated ${file} (${funcName})`);
    }
  }
}

// 1. Dashboard
stubFunction('src/app/(app)/dashboard/page.tsx', 'handleGenerateAISummary');
wipeRegex('src/app/(app)/dashboard/page.tsx', /<Button[^>]*onClick=\{handleGenerateAISummary\}[^>]*>[\s\S]*?<\/Button>/g);

// 2. Inventory
stubFunction('src/app/(app)/inventory/page.tsx', 'handleGenerateAISummary');
wipeRegex('src/app/(app)/inventory/page.tsx', /<Button[^>]*onClick=\{handleGenerateAISummary\}[^>]*>[\s\S]*?<\/Button>/g);

// 3. Expenses
stubFunction('src/app/(app)/expenses/page.tsx', 'handleGenerateAISummary');
wipeRegex('src/app/(app)/expenses/page.tsx', /<Button[^>]*onClick=\{handleGenerateAISummary\}[^>]*>[\s\S]*?<\/Button>/g);

// 4. CRM
stubFunction('src/app/(app)/crm/page.tsx', 'handleGenerateAISummary');
wipeRegex('src/app/(app)/crm/page.tsx', /<Button[^>]*onClick=\{handleGenerateAISummary\}[^>]*>[\s\S]*?<\/Button>/g);

// 5. Reports
stubFunction('src/app/(app)/reports/page.tsx', 'handleGenerateReportSummary');
wipeRegex('src/app/(app)/reports/page.tsx', /<Button[^>]*onClick=\{handleGenerateReportSummary\}[^>]*>[\s\S]*?<\/Button>/g);

// 6. Clients
stubFunction('src/app/(app)/clients/page.tsx', 'handleGenerateEmailDraft');
wipeRegex('src/app/(app)/clients/page.tsx', /<Button[^>]*onClick=\{handleGenerateEmailDraft\}[^>]*>[\s\S]*?<\/Button>/g);
wipeRegex('src/app/(app)/clients/page.tsx', /onRegenerate=\{[^{}]*handleGenerateClientNotes[^{}]*\}/g, '');

// 7. SmartInsightsTab
stubFunction('src/app/(app)/business/components/SmartInsightsTab.tsx', 'handleGenerateSalesForecast');
stubFunction('src/app/(app)/business/components/SmartInsightsTab.tsx', 'handleGenerateInventoryHealth');
wipeRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /<Button[^>]*onClick=\{handleGenerateSalesForecast\}[^>]*>[\s\S]*?<\/Button>/g);
wipeRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /<Button[^>]*onClick=\{handleGenerateInventoryHealth\}[^>]*>[\s\S]*?<\/Button>/g);

// 8. PurchasesTab (already wiped handles, need to fix TS error)
// The TS error was `generateSmartReplenishmentPlan` not found. That means it's still being called somewhere.
wipeRegex('src/app/(app)/business/components/PurchasesTab.tsx', /generateSmartReplenishmentPlan\([^)]*\)/g, 'null');

// 9. invoice-email
// Strip out everything in if (options.useAI && options.invoiceContext) 
wipeRegex('src/lib/utils/invoice-email.ts', /if\s*\(options\.useAI\s*&&\s*options\.invoiceContext\)\s*\{\s*try\s*\{[\s\S]*?\}\s*catch\s*\(error\)\s*\{[\s\S]*?\}\s*\}\s*else\s*\{/g);

