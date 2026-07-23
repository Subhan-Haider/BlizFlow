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

// 1. Remove AI Imports from Admin and Global Pages
replaceFileContent('src/app/features/page.tsx', (content) => {
  return content.replace(/{\s*id:\s*'ai-insights'[\s\S]*?},/g, '');
});

replaceFileContent('src/components/professional/ErrorBoundary.tsx', (content) => {
  content = content.replace(/\|\|\s*errorMessage\.includes\('AIEmailComposer'\)/g, '');
  content = content.replace(/import AIErrorHandler from '\.\/AIErrorHandler';/g, '');
  content = content.replace(/if\s*\(errorMessage\.includes\('aiApiFailoverService'\)\)[\s\S]*?return\s*<AIErrorHandler[\s\S]*?\/>;\s*\}/g, '');
  return content;
});

// 2. Remove AI Insights from Dashboard & Reporting
const insightFiles = [
  'src/app/(app)/reports/page.tsx',
  'src/app/(app)/inventory/page.tsx',
  'src/app/(app)/expenses/page.tsx',
  'src/app/(app)/dashboard/page.tsx',
  'src/app/(app)/crm/page.tsx',
  'src/app/(app)/clients/page.tsx',
  'src/app/(app)/business/components/PurchasesTab.tsx'
];

insightFiles.forEach(file => {
  replaceFileContent(file, (content) => {
    // Remove ai-insights imports
    content = content.replace(/import\s*\{[^}]*\}\s*from\s*'@\/lib\/services\/ai-insights';\n?/g, '');
    
    // Remove state variables for insights
    content = content.replace(/const\s+\[(aiInsights|insights|summary|plan|notes)[^;]+;\n?/g, '');
    content = content.replace(/const\s+\[(loadingInsights|generatingInsights|isGeneratingPlan|isGeneratingNotes)[^;]+;\n?/g, '');
    
    // Remove "Generate Insights" button and insight cards (this is tricky with regex, we'll strip known patterns)
    content = content.replace(/<Card[^>]*>\s*<CardHeader[^>]*>\s*<CardTitle[^>]*>(AI Insights|Smart Analysis|AI Summary).*?<\/Card>/gs, '');
    content = content.replace(/<Button[^>]*onClick=\{handleGenerate(Insights|Plan|Notes)\}[^>]*>.*?<\/Button>/gs, '');
    
    // Remove handleGenerate functions
    content = content.replace(/const\s+handleGenerate(Insights|Plan|Notes)\s*=\s*async\s*\([^)]*\)\s*=>\s*\{[\s\S]*?\}[\s]*;?\n?/g, '');
    
    return content;
  });
});

// 3. Remove AI Assistants from Point of Sale & Invoices
const assistantFiles = [
  'src/app/(app)/pos/page.tsx',
  'src/app/(app)/invoices/new/page.tsx',
  'src/app/(app)/invoices/[invoiceId]/edit/page.tsx',
  'src/app/(app)/business/components/ProductPagesTab.tsx'
];

assistantFiles.forEach(file => {
  replaceFileContent(file, (content) => {
    // Remove imports
    content = content.replace(/import\s*AIPOSAssistant\s*from\s*'@\/components\/pos\/AIPOSAssistant';\n?/g, '');
    content = content.replace(/import\s*\{\s*AIInvoiceAssistant\s*\}\s*from\s*'@\/components\/ai\/AIInvoiceAssistant';\n?/g, '');
    content = content.replace(/import\s*ProductPageAIAssistant\s*from\s*'@\/components\/business\/ProductPageAIAssistant';\n?/g, '');
    
    // Remove components from JSX (this targets self-closing tags and their props)
    content = content.replace(/<AIPOSAssistant[\s\S]*?\/>/g, '');
    content = content.replace(/<AIInvoiceAssistant[\s\S]*?\/>/g, '');
    content = content.replace(/<ProductPageAIAssistant[\s\S]*?\/>/g, '');
    
    // Remove state for them
    content = content.replace(/const\s+\[showAIAssistant[^;]+;\n?/g, '');
    content = content.replace(/const\s+\[isAIAssistantOpen[^;]+;\n?/g, '');
    
    return content;
  });
});
