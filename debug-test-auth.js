require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;

console.log('--- Credentials Diagnostic ---');
console.log('Project ID:', JSON.stringify(projectId));
console.log('Client Email:', JSON.stringify(clientEmail));

if (privateKey) {
    privateKey = privateKey.trim();
    if (privateKey.startsWith('"') && privateKey.endsWith('"')) privateKey = privateKey.slice(1, -1);
    if (privateKey.startsWith("'") && privateKey.endsWith("'")) privateKey = privateKey.slice(1, -1);
    privateKey = privateKey.replace(/\\n/g, '\n');
    privateKey = privateKey.trim();
    console.log('Cleaned Key Length:', privateKey.length);
    console.log('Key starts with:', JSON.stringify(privateKey.substring(0, 30)));
    console.log('Key ends with:', JSON.stringify(privateKey.slice(-30)));

    // Check for common mangling like spaces in the middle
    console.log('Key contains spaces:', privateKey.includes(' '));
}

async function run() {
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
        console.log('Attempting listCollections...');
        const collections = await db.listCollections();
        console.log('Firestore Success! Collections count:', collections.length);
    } catch (e) {
        console.log('FAILED');
        console.log('Code:', e.code);
        console.log('Message:', e.message);
    }
}

run();
