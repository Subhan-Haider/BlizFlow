const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const keyLine = lines.find(l => l.includes('FIREBASE_PRIVATE_KEY'));
if (keyLine) {
    const val = keyLine.split('=')[1].trim();
    console.log('Hex of first 200 chars:', Buffer.from(val.substring(0, 200)).toString('hex'));
}
