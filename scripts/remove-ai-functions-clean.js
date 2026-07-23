const fs = require('fs');
const path = require('path');

function replaceRegex(file, regex, replacement) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const newContent = content.replace(regex, replacement);
    if (content !== newContent) {
      fs.writeFileSync(target, newContent);
      console.log(`Updated ${file}`);
    }
  }
}

// 2. PurchasesTab
replaceRegex('src/app/(app)/business/components/PurchasesTab.tsx', /const\s+handleGeneratePlan\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// SmartInsightsTab
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /const\s+handleGenerateSalesForecasting\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /const\s+handleGenerateChurnAnalysis\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /const\s+handleGenerateInventoryInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /<Button[^>]*onClick=\{handleGenerate(SalesForecasting|ChurnAnalysis|InventoryInsights)\}[^>]*>[\s\S]*?<\/Button>/g, '');

// 4. Clients
replaceRegex('src/app/(app)/clients/page.tsx', /const\s+handleGenerateClientNotes\s*=\s*async\s*\([\s\S]*?\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');
replaceRegex('src/app/(app)/clients/page.tsx', /<Button[^>]*onClick=\{[^}]*handleGenerateClientNotes[^}]*\}[^>]*>[\s\S]*?<\/Button>/g, '');

// 5. CRM
replaceRegex('src/app/(app)/crm/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 6. Dashboard
replaceRegex('src/app/(app)/dashboard/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 7. Expenses
replaceRegex('src/app/(app)/expenses/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 8. Inventory
replaceRegex('src/app/(app)/inventory/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 9. Reports
replaceRegex('src/app/(app)/reports/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error:?\s*any\)\s*\{[\s\S]*?\}\s*finally\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 12. invoice-email
replaceRegex('src/lib/utils/invoice-email.ts', /import\s*\{\s*generateAIEmailContent\s*\}\s*from\s*'@\/lib\/utils\/ai-email';\n?/g, '');
replaceRegex('src/lib/utils/invoice-email.ts', /if\s*\(options\.useAI\s*&&\s*options\.invoiceContext\)\s*\{\s*try\s*\{[\s\S]*?\}\s*catch\s*\(error\)\s*\{[\s\S]*?\}\s*\}\s*else\s*\{/g, '{'); // Strip the AI branch


