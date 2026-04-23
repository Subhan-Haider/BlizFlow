require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

let privateKey = process.env.FIREBASE_PRIVATE_KEY;
if (privateKey) {
    privateKey = privateKey.replace(/\\n/g, '\n');
    const startMarker = '-----BEGIN PRIVATE KEY-----';
    const endMarker = '-----END PRIVATE KEY-----';
    const startIdx = privateKey.indexOf(startMarker);
    const endIdx = privateKey.indexOf(endMarker);
    if (startIdx !== -1 && endIdx !== -1) {
        privateKey = privateKey.substring(startIdx, endIdx + endMarker.length);
    }
}

console.log('Final Private Key Stats:');
console.log('Length:', privateKey ? privateKey.length : 0);
console.log('Starts ok:', privateKey ? privateKey.startsWith('-----BEGIN PRIVATE KEY-----') : false);
console.log('Ends ok:', privateKey ? privateKey.endsWith('-----END PRIVATE KEY-----') : false);

async function test() {
    try {
        admin.initializeApp({
            credential: admin.credential.cert({
                projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey,
            }),
        });
        console.log('SDK Initialized');
        const db = admin.firestore();
        const collections = await db.listCollections();
        console.log('Success! Count:', collections.length);
    } catch (e) {
        console.log('FAILED');
        console.log('Message:', e.message);
    }
}
test();
