const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const keyLine = lines.find(l => l.includes('FIREBASE_PRIVATE_KEY'));
if (keyLine) {
    console.log('Line found. Length:', keyLine.length);
    console.log('Quoted:', keyLine.includes('"'));
    console.log('Double quotes count:', (keyLine.match(/"/g) || []).length);
    if (keyLine.length > 100) {
        console.log('Middle chars (800-850):', JSON.stringify(keyLine.substring(800, 850)));
    }
}
