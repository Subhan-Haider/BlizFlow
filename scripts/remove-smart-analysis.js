const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/business/components/PurchasesTab.tsx');
let content = fs.readFileSync(target, 'utf8');

// 1. Remove states
content = content.replace(/const \[isAnalyzing, setIsAnalyzing\] = useState\(false\);\n?/, '');
content = content.replace(/const \[smartPlan, setSmartPlan\] = useState<any>\(null\);\n?/, '');

// 2. Remove handleSmartAnalysis function entirely
content = content.replace(/const handleSmartAnalysis = async \(\) => \{[\s\S]*?\n  \};\n?/, '');

// 3. Remove the Smart Analysis button
content = content.replace(
  /<Button\s+variant="outline"[\s\S]*?onClick=\{handleSmartAnalysis\}[\s\S]*?<\/Button>\n?/,
  ''
);

// 4. Remove the Smart Analysis Plan Card section
content = content.replace(
  /\{smartPlan && \([\s\S]*?<\/Card>\s*\)\}\n?/,
  ''
);

fs.writeFileSync(target, content);
console.log('Removed Smart Analysis from PurchasesTab');
