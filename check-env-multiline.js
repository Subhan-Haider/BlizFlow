const fs = require('fs');
const content = fs.readFileSync('.env.local', 'utf8');
const lines = content.split(/\r?\n/);
for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('FIREBASE_PRIVATE_KEY')) {
        console.log(`Line ${i + 1}:`, lines[i].substring(0, 50), '... [len:', lines[i].length, ']');
        if (lines[i].length < 1000) {
            console.log(`  WARNING: This line seems short for a private key.`);
            console.log(`  Full line: ${lines[i]}`);
        }
        // Check next few lines to see if the key continues
        console.log(`Line ${i + 2}:`, lines[i + 1] ? lines[i + 1].substring(0, 50) : 'EOF');
    }
}
