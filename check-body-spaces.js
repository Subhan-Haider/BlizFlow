require('dotenv').config({ path: '.env.local' });
let key = process.env.FIREBASE_PRIVATE_KEY;
if (key) {
    key = key.trim();
    if (key.startsWith('"') && key.endsWith('"')) key = key.slice(1, -1);

    const header = '-----BEGIN PRIVATE KEY-----';
    const footer = '-----END PRIVATE KEY-----';

    if (key.includes(header) && key.includes(footer)) {
        const body = key.substring(key.indexOf(header) + header.length, key.indexOf(footer));
        const spacesInBody = body.match(/ /g);
        console.log('Spaces in Base64 body count:', spacesInBody ? spacesInBody.length : 0);
        if (spacesInBody) {
            console.log('Sample context of space in body:', JSON.stringify(body.substring(body.indexOf(' ') - 10, body.indexOf(' ') + 10)));
        }
    }
}
