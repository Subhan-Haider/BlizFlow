const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');

if (fs.existsSync(envPath)) {
  let content = fs.readFileSync(envPath, 'utf8');

  // Extract necessary values
  const matchValue = (key) => {
    const regex = new RegExp(`^${key}=(.*)$`, 'm');
    const match = content.match(regex);
    return match ? match[1] : null;
  };
  
  const matchMultiline = (key) => {
    // For private key which is multiline
    const regex = new RegExp(`^${key}="?([\\s\\S]*?)"?$`, 'm');
    const match = content.match(regex);
    if (match) {
        // extract the actual key by stopping at END PRIVATE KEY
        const parts = match[1].split('-----END PRIVATE KEY-----');
        return parts[0] + '-----END PRIVATE KEY-----';
    }
    return null;
  };

  const projectId = matchValue('GOOGLE_PROJECT_ID') || matchValue('FIREBASE_PROJECT_ID');
  const clientEmail = matchValue('GOOGLE_CLIENT_EMAIL') || matchValue('FIREBASE_CLIENT_EMAIL');
  const privateKey = matchMultiline('GOOGLE_PRIVATE_KEY') || matchMultiline('FIREBASE_PRIVATE_KEY');
  
  const nextFirebaseKey = matchValue('NEXT_PUBLIC_FIREBASE_API_KEY');
  const googleClientId = matchValue('GOOGLE_CLIENT_ID');
  const googleClientSecret = matchValue('GOOGLE_CLIENT_SECRET');
  
  const paypalClientId = matchValue('PAYPAL_CLIENT_ID_SANDBOX');
  const paypalClientSecret = matchValue('PAYPAL_CLIENT_SECRET_SANDBOX');
  const paypalMode = matchValue('PAYPAL_MODE');
  const paypalRedirect = matchValue('PAYPAL_REDIRECT_URI');
  const appBaseUrl = matchValue('APP_BASE_URL');

  // Reconstruct cleanly
  let newContent = '';
  
  if (projectId) newContent += `FIREBASE_PROJECT_ID=${projectId}\n`;
  if (clientEmail) newContent += `FIREBASE_CLIENT_EMAIL=${clientEmail}\n`;
  if (privateKey) newContent += `FIREBASE_PRIVATE_KEY="${privateKey}"\n\n`;
  
  if (nextFirebaseKey) newContent += `NEXT_PUBLIC_FIREBASE_API_KEY=${nextFirebaseKey}\n\n`;
  
  if (googleClientId) newContent += `GOOGLE_CLIENT_ID=${googleClientId}\n`;
  if (googleClientSecret) newContent += `GOOGLE_CLIENT_SECRET=${googleClientSecret}\n\n`;
  
  if (paypalClientId) newContent += `PAYPAL_CLIENT_ID_SANDBOX=${paypalClientId}\n`;
  if (paypalClientSecret) newContent += `PAYPAL_CLIENT_SECRET_SANDBOX=${paypalClientSecret}\n`;
  if (paypalMode) newContent += `PAYPAL_MODE=${paypalMode}\n`;
  if (paypalRedirect) newContent += `PAYPAL_REDIRECT_URI=${paypalRedirect}\n\n`;
  
  if (appBaseUrl) newContent += `APP_BASE_URL=${appBaseUrl}\n`;

  fs.writeFileSync(envPath, newContent);
  console.log('Rewritten .env.local cleanly');
} else {
  console.log('.env.local not found');
}
