require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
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

async function test() {
    try {
        admin.initializeApp({
            credential: admin.credential.cert({
                projectId,
                clientEmail,
                privateKey,
            }),
        });
        console.log('SDK Init Success');
        const db = admin.firestore();
        const collections = await db.listCollections();
        console.log('Firestore Success! Collections found:', collections.length);
    } catch (e) {
        console.log('FAILED');
        console.log('Code:', e.code);
        console.log('Message:', e.message);
    }
}

test();
