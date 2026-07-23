const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');

if (fs.existsSync(envPath)) {
  let content = fs.readFileSync(envPath, 'utf8');

  // Keys to remove
  const keysToRemove = [
    'AUTH0_CLIENT_ID',
    'AUTH0_ISSUER_BASE_URL',
    'STRIPE_MCP_KEY',
    'AUTONOMA_CLIENT_ID',
    'AUTONOMA_SECRET_ID',
    'VITE_FIREBASE_PROJECT_ID'
  ];

  const lines = content.split('\n');
  const newLines = lines.filter(line => {
    return !keysToRemove.some(key => line.startsWith(key + '='));
  });

  fs.writeFileSync(envPath, newLines.join('\n'));
  console.log('Cleaned unused variables from .env.local');
} else {
  console.log('.env.local not found');
}
