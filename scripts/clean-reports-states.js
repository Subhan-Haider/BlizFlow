const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/reports/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// Remove AI states
content = content.replace(/const \[isGeneratingSummary, setIsGeneratingSummary\] = useState\(false\);\n?/, '');
content = content.replace(/const \[aiReportSummary, setAiReportSummary\] = useState<string \| null>\(null\);\n?/, '');

// Remove the handleGenerateReportSummary function
content = content.replace(/const handleGenerateReportSummary = async \(\) => \{[\s\S]*?\n  \};\n?/, '');

fs.writeFileSync(target, content);
console.log('Removed AI states from reports page');
