const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/lib/utils/invoice-email.ts');
if (fs.existsSync(target)) {
  let content = fs.readFileSync(target, 'utf8');

  // Strip dynamic import logic
  const match = content.match(/if\s*\(useAI\)\s*\{\s*try\s*\{\s*const\s*\{\s*generateAIEmailContent\s*\}\s*=\s*await\s*import\('@\/lib\/utils\/ai-email'\);[\s\S]*?\}\s*else\s*\{/);
  
  if (match) {
    content = content.replace(match[0], '{');
    fs.writeFileSync(target, content);
    console.log(`Updated invoice-email.ts`);
  }
}
