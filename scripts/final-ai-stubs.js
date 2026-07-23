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

function appendToTop(file, contentToAdd) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    if (!content.includes(contentToAdd.trim())) {
      const parts = content.split(/(import\s+.*?;\n)/);
      if (parts.length > 2) {
        let lastImportIdx = 0;
        for (let i = 0; i < parts.length; i++) {
          if (parts[i].startsWith('import ')) {
            lastImportIdx = i;
          }
        }
        parts[lastImportIdx] += `\n${contentToAdd}\n`;
        fs.writeFileSync(target, parts.join(''));
        console.log(`Updated ${file} (top)`);
      } else {
        fs.writeFileSync(target, `${contentToAdd}\n${content}`);
      }
    }
  }
}

// 1. Dashboard, CRM, Expenses, Inventory
const files = [
  'src/app/(app)/dashboard/page.tsx',
  'src/app/(app)/crm/page.tsx',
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
const handleGenerateAISummary = async () => {};
`;

files.forEach(f => {
  appendToTop(f, dummyCode);
});

// 2. Clients
appendToTop('src/app/(app)/clients/page.tsx', `
type ClientData = any;
const handleGenerateClientNotes = async (m: any) => {};
const handleGenerateEmailDraft = async () => {};
`);

// 3. SmartInsightsTab
appendToTop('src/app/(app)/business/components/SmartInsightsTab.tsx', `
const handleGenerateSalesForecast = async () => {};
const handleGenerateInventoryHealth = async () => {};
`);

// 4. PurchasesTab
appendToTop('src/app/(app)/business/components/PurchasesTab.tsx', `
const generateSmartReplenishmentPlan = async (m: any) => {};
const handleGeneratePlan = async () => {};
`);

// 5. Reports
appendToTop('src/app/(app)/reports/page.tsx', `
const generateReportSummary = async (m: any) => "";
const handleGenerateReportSummary = async () => {};
`);

// 6. invoice-email.ts
appendToTop('src/lib/utils/invoice-email.ts', `
const generateAIEmailContent = async (m: any) => "";
`);

// 7. Fix PurchasesTab remaining reference to generateSmartReplenishmentPlan
replaceRegex('src/app/(app)/business/components/PurchasesTab.tsx', /generateSmartReplenishmentPlan\([^)]*\)/g, 'null');

