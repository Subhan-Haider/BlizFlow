const fs = require('fs');
const path = require('path');
const https = require('https');

// Manually parse .env.local to avoid dependency on dotenv package if not installed
// and to ensure we read exactly what is on disk
const envPath = path.resolve(__dirname, '../.env.local');
console.log('Reading .env.local from:', envPath);

try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const envVars = {};

    envContent.split('\n').forEach(line => {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim().replace(/^["'](.*)["']$/, '$1'); // remove quotes
            envVars[key] = value;
        }
    });

    const clientId = envVars['PAYPAL_CLIENT_ID_SANDBOX'];
    const secret = envVars['PAYPAL_CLIENT_SECRET_SANDBOX'];
    const mode = envVars['PAYPAL_MODE'] || 'sandbox';

    console.log('Credentials loaded:');
    console.log('Client ID:', clientId ? clientId.substring(0, 5) + '...' : 'MISSING');
    console.log('Secret:', secret ? secret.substring(0, 5) + '...' : 'MISSING');
    console.log('Mode:', mode);

    if (!clientId || !secret) {
        console.error('ERROR: Missing credentials in .env.local');
        process.exit(1);
    }

    const auth = Buffer.from(`${clientId}:${secret}`).toString('base64');
    const hostname = mode === 'live' ? 'api-m.paypal.com' : 'api-m.sandbox.paypal.com';

    const options = {
        hostname: hostname,
        path: '/v1/oauth2/token',
        method: 'POST',
        headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json'
        }
    };

    console.log(`\nAttempting connection to https://${hostname}/v1/oauth2/token...`);

    const req = https.request(options, (res) => {
        console.log(`Status Code: ${res.statusCode}`);

        let data = '';
        res.on('data', (chunk) => {
            data += chunk;
        });

        res.on('end', () => {
            try {
                const json = JSON.parse(data);
                if (res.statusCode === 200) {
                    console.log('SUCCESS! Access Token retrieved.');
                    console.log('Scope:', json.scope);
                } else {
                    console.error('FAILED.');
                    console.error('Error:', JSON.stringify(json, null, 2));
                }
            } catch (e) {
                console.error('Failed to parse response:', data);
            }
        });
    });

    req.on('error', (e) => {
        console.error('Network Error:', e);
    });

    req.write('grant_type=client_credentials');
    req.end();

} catch (err) {
    console.error('Failed to read .env.local:', err.message);
}
