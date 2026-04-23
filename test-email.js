const { default: emailRoutingService } = require('./src/services/emailRoutingService');
const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

async function testEmail() {
    console.log('Testing Email Routing Service...');
    console.log('SMTP_USER:', process.env.SMTP_USER ? 'SET' : 'MISSING');
    console.log('SMTP_PASS:', process.env.SMTP_PASS ? 'SET' : 'MISSING');
    console.log('SMTP_HOST:', process.env.SMTP_HOST || 'smtp.gmail.com');
    console.log('SMTP_PORT:', process.env.SMTP_PORT || '587');

    const result = await emailRoutingService.sendEmail('systemAlerts', {
        to: 'test@example.com', // Change this to a real email to test
        from: process.env.SMTP_USER || 'noreply@blizflow.online',
        subject: 'Test Email from BlizFlow',
        html: '<h1>This is a test email</h1><p>If you receive this, SMTP is working!</p>',
    });

    console.log('Result:', result);
}

testEmail().catch(console.error);
