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

// 1. admin/api-keys-management/page.tsx
replaceRegex('src/app/(app)/admin/api-keys-management/page.tsx', /import\s*aiApiFailoverService\s*from\s*'@\/services\/aiApiFailoverService';\n?/g, '');
replaceRegex('src/app/(app)/admin/api-keys-management/page.tsx', /const\s+handleTestFailover\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');
replaceRegex('src/app/(app)/admin/api-keys-management/page.tsx', /<Button[^>]*onClick=\{handleTestFailover\}[^>]*>[\s\S]*?<\/Button>/g, '');
replaceRegex('src/app/(app)/admin/api-keys-management/page.tsx', /<div[^>]*>[\s\S]*?handleTestFailover[\s\S]*?<\/div>/g, ''); // Need to be careful here, maybe just remove the button.

// 2. PurchasesTab
replaceRegex('src/app/(app)/business/components/PurchasesTab.tsx', /const\s+handleGeneratePlan\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 3. SmartInsightsTab
replaceRegex('src/app/(app)/business/components/SmartInsightsTab.tsx', /import\s*\{\s*[^}]*\s*\}\s*from\s*'@\/lib\/services\/ai-insights';\n?/g, '');

// 4. Clients
replaceRegex('src/app/(app)/clients/page.tsx', /const\s+handleGenerateClientNotes\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 5. CRM
replaceRegex('src/app/(app)/crm/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 6. Dashboard
replaceRegex('src/app/(app)/dashboard/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 7. Expenses
replaceRegex('src/app/(app)/expenses/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 8. Inventory
replaceRegex('src/app/(app)/inventory/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 9. Reports
replaceRegex('src/app/(app)/reports/page.tsx', /const\s+handleGenerateInsights\s*=\s*async\s*\(\)\s*=>\s*\{[\s\S]*?catch\s*\(error\)\s*\{[\s\S]*?\}\s*\};\n?/g, '');

// 10. layout
replaceRegex('src/app/layout.tsx', /import\s*AIErrorHandler\s*from\s*'@\/components\/professional\/AIErrorHandler';\n?/g, '');
replaceRegex('src/app/layout.tsx', /<AIErrorHandler\s*\/>/g, '');

// 11. businessSummaryTemplates
replaceRegex('src/lib/services/businessSummaryTemplates.ts', /import\s*type\s*\{\s*BusinessMetrics\s*\}\s*from\s*'\.\/ai-insights';\n?/g, "export type BusinessMetrics = any;\n");

// 12. invoice-email
replaceRegex('src/lib/utils/invoice-email.ts', /import\s*\{\s*generateAIEmailContent\s*\}\s*from\s*'@\/lib\/utils\/ai-email';\n?/g, '');
// For invoice-email, there's a big if block: if (options.useAI && options.invoiceContext) { ... } else { ... }
replaceRegex('src/lib/utils/invoice-email.ts', /if\s*\(options\.useAI\s*&&\s*options\.invoiceContext\)\s*\{[\s\S]*?\}\s*else\s*\{/g, '{'); // Strip the AI branch

