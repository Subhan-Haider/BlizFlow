const fs = require('fs');
const path = require('path');

function replaceExact(file, searchRegex, replacement) {
  const target = path.join(__dirname, '..', file);
  if (fs.existsSync(target)) {
    let content = fs.readFileSync(target, 'utf8');
    const newContent = content.replace(searchRegex, replacement);
    if (content !== newContent) {
      fs.writeFileSync(target, newContent);
      console.log(`Updated ${file}`);
    }
  }
}

// 1. admin/remote-settings/page.tsx
// State: enableSMSNotifications: false,
replaceExact('src/app/(app)/admin/remote-settings/page.tsx', /\s*enableSMSNotifications:\s*false,/, '');

// JSX block for remote-settings
replaceExact('src/app/(app)/admin/remote-settings/page.tsx', 
  /<div className="flex items-center justify-between">\s*<div>\s*<Label>SMS Notifications<\/Label>\s*<p className="text-sm text-gray-500">Enable SMS notifications<\/p>\s*<\/div>\s*<Switch\s*checked=\{settings\.enableSMSNotifications\}\s*onCheckedChange=\{\(checked\) => setSettings\(\{ \.\.\.settings, enableSMSNotifications: checked \}\)\}\s*\/>\s*<\/div>/g, 
  '');

// 2. admin/features/page.tsx
// State: smsNotifications: { enabled: false, locked: false },
replaceExact('src/app/(app)/admin/features/page.tsx', /\s*smsNotifications:\s*\{\s*enabled:\s*false,\s*locked:\s*false\s*\},/, '');
// Array element: { key: 'smsNotifications', label: 'SMS Notifications', icon: '💬' },
replaceExact('src/app/(app)/admin/features/page.tsx', /\s*\{\s*key:\s*'smsNotifications',\s*label:\s*'SMS Notifications',\s*icon:\s*'💬'\s*\},/, '');

// 3. admin/no-code-builder/page.tsx
// Array element: { id: 'sms', name: 'SMS Notifications', description: 'Send SMS notifications', enabled: false },
replaceExact('src/app/(app)/admin/no-code-builder/page.tsx', /\s*\{\s*id:\s*'sms',\s*name:\s*'SMS Notifications',\s*description:\s*'Send SMS notifications',\s*enabled:\s*false\s*\},/, '');

