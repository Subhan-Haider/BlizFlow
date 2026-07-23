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

// Just add dummy types and functions so the compiler is happy
// and remove the actual button from the JSX. The functions will be dead code.

const files = [
  'src/app/(app)/crm/page.tsx',
  'src/app/(app)/dashboard/page.tsx',
  'src/app/(app)/expenses/page.tsx',
  'src/app/(app)/inventory/page.tsx',
];

const dummyCode = `
type CRMMetrics = any;
const generateCRMSummary = async (m: any) => "";
type BusinessMetrics = any;
const generateBusinessSummary = async (m: any) => "";
type ExpenseMetrics = any;
const generateExpenseSummary = async (m: any) => "";
type InventoryMetrics = any;
const generateInventorySummary = async (m: any) => "";
`;

files.forEach(f => {
  // Add dummy functions after imports
  replaceRegex(f, /(import\s+[\s\S]+?from\s+'[^']+';\n+)/, `$1${dummyCode}\n`);
  
  // Strip imports
  replaceRegex(f, /import\s*\{[^}]*\}\s*from\s*'@\/lib\/services\/ai-insights';\n?/g, '');
  
  // Strip buttons
  replaceRegex(f, /<Button[^>]*onClick=\{handleGenerateAISummary\}[^>]*>[\s\S]*?<\/Button>/g, '');
  
  // Strip the AI insights card entirely since they click a button to show it, or it shows based on state
  replaceRegex(f, /\{aiInsights\s*&&\s*\([\s\S]*?<\/Card>\s*\)\}/g, '');
});

