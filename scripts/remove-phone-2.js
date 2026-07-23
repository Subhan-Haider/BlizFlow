const fs = require('fs');
const path = require('path');

function replaceFileContent(filePath, replacerFunc) {
  const fullPath = path.join(__dirname, '..', filePath);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    let newContent = replacerFunc(content);
    if (content !== newContent) {
      fs.writeFileSync(fullPath, newContent);
      console.log(`Updated ${filePath}`);
    }
  }
}

// 1. twoFactorService.ts
replaceFileContent('src/services/twoFactorService.ts', (content) => {
  content = content.replace(/async\s+enablePhone2FA\([^)]*\)\s*(?::\s*Promise<[^>]+>)?\s*\{[\s\S]*?(?=\s*\/\*\*|\s*async\s+verifyAndEnablePhone2FA)/, `async enablePhone2FA() { return { success: false, message: 'Phone 2FA is disabled' }; }\n\n`);
  content = content.replace(/async\s+verifyAndEnablePhone2FA\([^)]*\)\s*(?::\s*Promise<[^>]+>)?\s*\{[\s\S]*?(?=\s*\/\*\*|\s*async\s+generateBackupCodes)/, `async verifyAndEnablePhone2FA() { return false; }\n\n`);
  content = content.replace(/async\s+sendPhone2FACode\([^)]*\)\s*(?::\s*Promise<[^>]+>)?\s*\{[\s\S]*?(?=\s*\/\*\*|\s*private)/, `async sendPhone2FACode() { return { success: false, message: 'Phone 2FA is disabled' }; }\n\n`);
  return content;
});

// 2. Settings Security Page
replaceFileContent('src/app/(app)/settings/security/page.tsx', (content) => {
  // Remove SMS section completely
  // Finding a robust way to strip it is hard with regex, so we'll just mock it.
  content = content.replace(/\{phone2FaEnabled\s*\?\s*\'Disable\'\s*:\s*\'Enable\'\}/g, `'Disabled'`);
  content = content.replace(/phone2FaEnabled\s*\?\s*\'Enabled\'\s*:\s*\'Not Configured\'/g, `'Not Configured'`);
  // Remove actual function logic
  content = content.replace(/const\s+handleEnableSMS2FA\s*=\s*async\s*\([^)]*\)\s*=>\s*\{[\s\S]*?(?=\s*const\s+handleVerifySMS2FA)/, 'const handleEnableSMS2FA = async () => {};\n');
  content = content.replace(/const\s+handleVerifySMS2FA\s*=\s*async\s*\([^)]*\)\s*=>\s*\{[\s\S]*?(?=\s*const\s+handleDisable2FA)/, 'const handleVerifySMS2FA = async (e: React.FormEvent) => { e.preventDefault(); };\n');
  return content;
});

// 3. Settings Notifications Page
replaceFileContent('src/app/(app)/settings/notifications/page.tsx', (content) => {
  // Mock SMS toggle to always be false
  content = content.replace(/const\s+\[smsNotifications,\s*setSmsNotifications\]\s*=\s*useState[^;]+;/g, 'const smsNotifications = false; const setSmsNotifications = (v: any) => {};');
  return content;
});

// 4. CRM, Invoicing, POS
['src/app/(app)/clients/page.tsx', 'src/app/(app)/crm/page.tsx'].forEach(file => {
  replaceFileContent(file, (content) => {
    return content.replace(/placeholder="Phone number"/g, 'placeholder="Disabled" disabled');
  });
});

replaceFileContent('src/app/(app)/pos/page.tsx', (content) => {
  content = content.replace(/placeholder="Phone Number"/g, 'placeholder="Disabled" disabled');
  content = content.replace(/onChange=\{\(e\)\s*=>\s*setCustomerPhone\(e\.target\.value\)\}/g, '');
  return content;
});

replaceFileContent('src/app/store/[ownerId]/checkout/page.tsx', (content) => {
  content = content.replace(/<Label htmlFor="phone">Phone Number<\/Label>/g, '');
  content = content.replace(/<Input\s+id="phone"[\s\S]*?(?=<\/div>)/, '');
  return content;
});

replaceFileContent('src/app/(app)/business/components/ProductPagesTab.tsx', (content) => {
  content = content.replace(/<Label htmlFor="businessPhone">Public Phone Number<\/Label>/g, '');
  content = content.replace(/<Input\s+id="businessPhone"[\s\S]*?(?=<\/div>)/, '');
  return content;
});

