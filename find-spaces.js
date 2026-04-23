require('dotenv').config({ path: '.env.local' });
let key = process.env.FIREBASE_PRIVATE_KEY;
if (key) {
    key = key.trim();
    if (key.startsWith('"') && key.endsWith('"')) key = key.slice(1, -1);

    // Diagnostic: Where are the spaces?
    const spaceIndices = [];
    for (let i = 0; i < key.length; i++) {
        if (key[i] === ' ') spaceIndices.push(i);
    }
    console.log('Space count:', spaceIndices.length);
    console.log('First 5 space indices:', spaceIndices.slice(0, 5));

    if (spaceIndices.length > 0) {
        console.log('Context around first space:', JSON.stringify(key.substring(spaceIndices[0] - 10, spaceIndices[0] + 10)));
    }
}
