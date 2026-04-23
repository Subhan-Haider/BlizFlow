const fs = require('fs');
let code = fs.readFileSync('src/lib/services/ai-insights.ts', 'utf8');

const regex1 = /    const result = await aiApiFailoverService\.callWithProviderFailover\([\s\S]*?if \(result\.success && result\.content\) {[\s\S]*?return typeof result\.content === 'string' \? result\.content : String\(result\.content\);\s*}\s*throw new Error\('AI providers failed'\);/g;

code = code.replace(regex1, `    const result = await getAIInsight(prompt);
    if (result) {
      return result;
    }
    
    throw new Error('AI providers failed');`);

const regex2 = /    const result = await aiApiFailoverService\.callWithProviderFailover\([\s\S]*?if \(result\.success && result\.content\) {[\s\S]*?return result\.content;\s*}\s*throw new Error\('AI providers failed'\);/g;

code = code.replace(regex2, `    const result = await getAIInsight(prompt);
    if (result) {
      return result;
    }
    
    throw new Error('AI providers failed');`);

fs.writeFileSync('src/lib/services/ai-insights.ts', code);
