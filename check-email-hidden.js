const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split('\n');
const emailLine = lines.find(l => l.includes('FIREBASE_CLIENT_EMAIL'));
if (emailLine) {
    const val = emailLine.split('=')[1].trim();
    console.log('Email Value:', JSON.stringify(val));
    console.log('Hex:', Buffer.from(val).toString('hex'));
}
