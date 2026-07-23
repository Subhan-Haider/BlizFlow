const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '../src/app/(app)/settings/profile/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// We know the JSX block structure. Let's find it.
const phoneBlockStart = content.indexOf('<div className="space-y-3">\n                    <div className="flex justify-between items-center">\n                      <Label htmlFor="phone"');
const phoneBlockEnd = content.indexOf('<div className="space-y-3">\n                    <Label htmlFor="company"');
if (phoneBlockStart !== -1 && phoneBlockEnd !== -1) {
  content = content.substring(0, phoneBlockStart) + content.substring(phoneBlockEnd);
}

const addressBlockStart = content.indexOf('<div className="space-y-3">\n                  <Label htmlFor="address"');
const addressBlockEnd = content.indexOf('<div className="space-y-3">\n                  <Label htmlFor="bio"');
if (addressBlockStart !== -1 && addressBlockEnd !== -1) {
  content = content.substring(0, addressBlockStart) + content.substring(addressBlockEnd);
}

const bioBlockStart = content.indexOf('<div className="space-y-3">\n                  <Label htmlFor="bio"');
const bioBlockEnd = content.indexOf('<div className="pt-6 border-t flex justify-end gap-4">');
if (bioBlockStart !== -1 && bioBlockEnd !== -1) {
  content = content.substring(0, bioBlockStart) + content.substring(bioBlockEnd);
}

// Remove state variables
content = content.replace(/const\s+\[phone,\s*setPhone\]\s*=\s*useState<string>\(''\);/g, '');
content = content.replace(/const\s+\[phoneVerified,\s*setPhoneVerified\]\s*=\s*useState<boolean>\(false\);/g, '');
content = content.replace(/const\s+\[address,\s*setAddress\]\s*=\s*useState<string>\(''\);/g, '');
content = content.replace(/const\s+\[bio,\s*setBio\]\s*=\s*useState<string>\(''\);/g, '');

// Remove verification handler entirely
const handleVerifyPhoneStart = content.indexOf('const handleVerifyPhone = async (e: React.FormEvent) => {');
const handleSaveStart = content.indexOf('const handleUpdateProfile = async (e: React.FormEvent) => {');
if (handleVerifyPhoneStart !== -1 && handleSaveStart !== -1) {
  content = content.substring(0, handleVerifyPhoneStart) + content.substring(handleSaveStart);
}

fs.writeFileSync(target, content);
console.log('Updated profile settings page.');
