
const fetch = require('node-fetch');

async function test() {
    try {
        console.log('Testing /api/invoice/generate-note...');
        const response = await fetch('http://localhost:3000/api/invoice/generate-note', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                userId: 'test-user-id',
                clientName: 'Test Client',
                invoiceTotal: 100,
                invoiceType: 'standard'
            }),
        });

        console.log('Status:', response.status);
        const text = await response.text();
        console.log('Response body:', text);
    } catch (error) {
        console.error('Error:', error.message);
    }
}

test();
