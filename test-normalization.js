require('dotenv').config({ path: '.env.local' });
const admin = require('firebase-admin');

let key = process.env.FIREBASE_PRIVATE_KEY || '';
const header = '-----BEGIN PRIVATE KEY-----';
const footer = '-----END PRIVATE KEY-----';

function normalizeKey(raw) {
    if (!raw) return '';

    // 1. Convert escapes
    let normalized = raw.replace(/\\n/g, '\n');

    // 2. Find markers
    const startIdx = normalized.indexOf(header);
    const endIdx = normalized.indexOf(footer);

    if (startIdx === -1 || endIdx === -1) {
        console.log('Markers not found, trying raw body extraction');
        // Just strip anything not base64-ish
        let body = normalized.replace(/-----BEGIN.*?-----/g, '').replace(/-----END.*?-----/g, '');
        body = body.replace(/[^A-Za-z0-9+/=]/g, '');
        return header + '\n' + body + '\n' + footer;
    }

    let body = normalized.substring(startIdx + header.length, endIdx);
    // 3. Strip ALL whitespace and garbage from the body
    body = body.replace(/[^A-Za-z0-9+/=]/g, '');

    // 4. Reconstruct with standard 64-char wraps (optional, but cleaner)
    return header + '\n' + body + '\n' + footer;
}

const finalKey = normalizeKey(key);

async function test() {
    try {
        admin.initializeApp({
            credential: admin.credential.cert({
                projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey: finalKey,
            }),
        });
        console.log('SDK Initialized');
        const db = admin.firestore();
        const collections = await db.listCollections();
        console.log('SUCCESS! Collections:', collections.length);
    } catch (e) {
        console.log('FAILED');
        console.log('Error Message:', e.message);
        console.log('Cleaned Key Length:', finalKey.length);
        console.log('Cleaned Key Body Length:', finalKey.length - header.length - footer.length - 2);
    }
}

test();
