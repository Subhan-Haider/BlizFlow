const fs = require('fs');
const path = require('path');

const target1 = path.join(__dirname, '../src/app/(app)/settings/profile/page.tsx');
let content1 = fs.readFileSync(target1, 'utf8');

// 1. Remove Phone Number
content1 = content1.replace(/<div className="space-y-3">\s*<div className="flex justify-between items-center">\s*<Label htmlFor="phone"[\s\S]*?<\/div>\s*<\/div>/, '');

// 2. Remove Full Address
content1 = content1.replace(/<div className="space-y-3">\s*<Label htmlFor="address"[\s\S]*?<\/div>\s*<\/div>/, '');

// 3. Remove Bio
content1 = content1.replace(/<div className="space-y-3">\s*<Label htmlFor="bio"[\s\S]*?(?=<div className="pt-6 border-t)/, '');

// 4. Remove state variables
content1 = content1.replace(/const\s+\[phone,\s*setPhone\]\s*=\s*useState[^;]+;/g, '');
content1 = content1.replace(/const\s+\[phoneVerified,\s*setPhoneVerified\]\s*=\s*useState[^;]+;/g, '');
content1 = content1.replace(/const\s+\[address,\s*setAddress\]\s*=\s*useState[^;]+;/g, '');
content1 = content1.replace(/const\s+\[bio,\s*setBio\]\s*=\s*useState[^;]+;/g, '');

// 5. Remove verify handler
content1 = content1.replace(/const\s+handleVerifyPhone\s*=\s*async\s*\([^)]*\)\s*=>\s*\{[\s\S]*?(?=\s*const\s+handleUpdateProfile)/, '');

// 6. Remove variables from update payload
content1 = content1.replace(/phone(:\s*phone)?,?\s*/g, (match) => match.includes('hone') ? '' : match);
content1 = content1.replace(/address(:\s*address)?,?\s*/g, (match) => match.includes('ddress') ? '' : match);
content1 = content1.replace(/bio(:\s*bio)?,?\s*/g, (match) => match.includes('bio') ? '' : match);

fs.writeFileSync(target1, content1);
console.log('Updated profile settings page.');

const target2 = path.join(__dirname, '../src/app/(app)/profile/page.tsx');
if (fs.existsSync(target2)) {
  let content2 = fs.readFileSync(target2, 'utf8');
  content2 = content2.replace(/<div[^>]*>\s*<Label htmlFor="address"[\s\S]*?<\/div>\s*<\/div>/g, '');
  content2 = content2.replace(/<div[^>]*>\s*<Label htmlFor="bio"[\s\S]*?<\/div>\s*<\/div>/g, '');
  content2 = content2.replace(/<div[^>]*>\s*<Label htmlFor="phone"[\s\S]*?<\/div>\s*<\/div>/g, '');
  fs.writeFileSync(target2, content2);
  console.log('Updated public profile page.');
}
