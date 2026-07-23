const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/services/freeSubscriptionService.ts');
let content = fs.readFileSync(target, 'utf8');

content = content.replace(/\s*aiAssistant:\s*\{[\s\S]*?\},?\n?/g, '');

fs.writeFileSync(target, content);
console.log('Removed aiAssistant from freeSubscriptionService');
