const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const keyLine = lines.find(l => l.includes('FIREBASE_PRIVATE_KEY'));
if (keyLine) {
    const qIndex = keyLine.indexOf('"', 25); // find quote after the opening one
    if (qIndex !== -1 && qIndex < keyLine.length - 5) {
        console.log('INTERNAL QUOTE FOUND at', qIndex);
        console.log('Context:', JSON.stringify(keyLine.substring(qIndex - 50, qIndex + 50)));
    } else {
        console.log('No internal quote found (except possibly at the very end)');
    }
}
