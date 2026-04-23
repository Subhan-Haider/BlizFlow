require('dotenv').config({ path: '.env.local' });
const key = process.env.FIREBASE_PRIVATE_KEY;
if (key) {
    console.log('Last 100 chars (raw):');
    console.log(JSON.stringify(key.slice(-100)));

    // Test cleaning
    let clean = key.trim();
    if (clean.startsWith('"') && clean.endsWith('"')) clean = clean.slice(1, -1);
    clean = clean.replace(/\\n/g, '\n');
    clean = clean.trim();

    console.log('Cleaned last 50 chars:');
    console.log(JSON.stringify(clean.slice(-50)));
}
