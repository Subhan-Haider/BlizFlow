const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const keyLine = lines.find(l => l.includes('FIREBASE_PRIVATE_KEY'));
if (keyLine) {
    const quotes = [];
    for (let i = 0; i < keyLine.length; i++) {
        if (keyLine[i] === '"') quotes.push({ index: i, context: keyLine.substring(i - 10, i + 10) });
    }
    console.log('Quotes found:', quotes);
}
