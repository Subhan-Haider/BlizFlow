require('dotenv').config({ path: '.env.local' });
const key = process.env.FIREBASE_PRIVATE_KEY;
if (key) {
    console.log('--- App-Seen Key ---');
    console.log('Length:', key.length);
    console.log('Ends with:', JSON.stringify(key.slice(-50)));
} else {
    console.log('Key is MISSING');
}
