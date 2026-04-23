require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

console.log('--- Environment Check ---');
console.log('Project ID:', process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
console.log('Client Email:', process.env.FIREBASE_CLIENT_EMAIL);
const key = process.env.FIREBASE_PRIVATE_KEY;
console.log('Has Private Key:', !!key);

if (key) {
    console.log('Key Length:', key.length);
    console.log('Key Starts with Header:', key.trim().startsWith('-----BEGIN PRIVATE KEY-----'));
}

async function test() {
    try {
        let privateKey = key;
        if (privateKey) {
            privateKey = privateKey.trim();
            if (privateKey.startsWith('"') && privateKey.endsWith('"')) privateKey = privateKey.slice(1, -1);
            if (privateKey.startsWith("'") && privateKey.endsWith("'")) privateKey = privateKey.slice(1, -1);
            privateKey = privateKey.replace(/\\n/g, '\n');
            privateKey = privateKey.trim();
        }

        admin.initializeApp({
            credential: admin.credential.cert({
                projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey: privateKey,
            }),
        });

        console.log('SDK Initialized. Testing Firestore listCollections...');
        const db = admin.firestore();
        const collections = await db.listCollections();
        console.log('Success! Found collections:', collections.length);
    } catch (e) {
        console.error('Test Failed!');
        console.error('Error Code:', e.code);
        console.error('Error Message:', e.message);
        if (e.details) console.error('Error Details:', e.details);
    }
}

test();
