const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/reports/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// 1. Move 'use client'
if (content.includes("'use client'")) {
  content = content.replace(/'use client';?\n?/g, '');
  content = `'use client';\n` + content;
}

// 2. Remove AI report buttons and cards
content = content.replace(
  /\{!aiReportSummary && \(\s*<Button\s*onClick=\{handleGenerateReportSummary\}[\s\S]*?<\/Button>\s*\)\}/,
  ''
);

content = content.replace(
  /\{\/\* AI Report Summary \*\/\}\s*\{aiReportSummary && \(\s*<Card[\s\S]*?<\/Card>\s*\)\}/,
  ''
);

// 3. Remove the import line for generateReportSummary
content = content.replace(
  /import \{ generateReportSummary, type ReportData \} from '@\/lib\/services\/ai-insights';/,
  ''
);

// 4. Add the ReportData type manually
const typeStub = `
export type ReportData = {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  topCategories: Array<{ category: string; amount: number }>;
  topClients: Array<{ name: string; amount: number }>;
  monthlyRevenue: Array<{ month: string; amount: number }>;
};
`;
content = content.replace(/import ReactMarkdown from 'react-markdown';/, typeStub);

fs.writeFileSync(target, content);
console.log('Fixed reports page');
