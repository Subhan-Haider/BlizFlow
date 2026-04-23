const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const keyLine = lines.find(l => l.includes('FIREBASE_PRIVATE_KEY'));
if (keyLine) {
    const qIndex = keyLine.indexOf('"', 1); // skip the first opening quote
    console.log('Index of second quote:', qIndex);
    console.log('Context around second quote:', JSON.stringify(keyLine.substring(qIndex - 20, qIndex + 20)));
}
