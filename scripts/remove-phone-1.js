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

// 1. twoFactorService.ts - Rip out SMS logic
replaceFileContent('src/services/twoFactorService.ts', (content) => {
  // Replace SMS methods with mock responses or remove them entirely
  content = content.replace(/async\s+enableSms2FA\([^)]*\)\s*\{[^}]+\}/, `async enableSms2FA() { return { success: false, message: 'SMS 2FA is disabled' }; }`);
  content = content.replace(/async\s+verifySmsCode\([^)]*\)\s*\{[^}]+\}/, `async verifySmsCode() { return { success: false, message: 'SMS 2FA is disabled' }; }`);
  content = content.replace(/async\s+sendSmsVerification\([^)]*\)\s*\{[\s\S]*?(?=\s*async\s+disable2FA)/, `async sendSmsVerification() { return { success: false, message: 'SMS is disabled' }; }\n`);
  return content;
});

// 2. Profile page
replaceFileContent('src/app/(app)/settings/profile/page.tsx', (content) => {
  // Remove phone field from state
  content = content.replace(/const\s+\[phone,\s*setPhone\]\s*=\s*useState[^;]+;/g, '');
  content = content.replace(/const\s+\[phoneVerified,\s*setPhoneVerified\]\s*=\s*useState[^;]+;/g, '');
  // Remove phone verification handlers
  content = content.replace(/const\s+handleVerifyPhone\s*=\s*async\s*\([^)]*\)\s*=>\s*\{[\s\S]*?(?=\s*const\s+handleSave)/, '');
  // Remove phone input block (JSX)
  content = content.replace(/<div[^>]*>\s*<Label htmlFor="phone"[\s\S]*?(?=<\/div>\s*<\/div>\s*<\/CardContent>)/, '');
  return content;
});
