const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/admin/page.tsx');
let content = fs.readFileSync(target, 'utf8');

const keepRoutes = new Set([
  'subscriptions',
  'free-subscription',
  'subscription-visibility',
  'subscription-limits',
  'subscription-features',
  'settings',
  'features',
  'super-admin-settings',
  'invoices',
  'invoice-themes',
  'content',
  'revenue',
  'user-roles'
]);

let cardsRemoved = 0;
// We need a regex that can match <Card ... > ... </Card> 
// Be careful with nested tags. Since these are simple cards, we can match <Card className="cursor-pointer... onClick={() => router.push('/admin/[route]')}> ... </Card>
// A safer way is to split by `<Card className="cursor-pointer`

const parts = content.split('<Card className="cursor-pointer');
let newContent = parts[0];

for (let i = 1; i < parts.length; i++) {
  const part = parts[i];
  const routeMatch = part.match(/router\.push\('\/admin\/([^']+)'\)/);
  if (routeMatch) {
    const route = routeMatch[1];
    if (keepRoutes.has(route)) {
      newContent += '<Card className="cursor-pointer' + part;
    } else {
      // Remove it. The part goes up to </Card>. But what if there's stuff after </Card>?
      // part string looks like: `... </Card>\n\n          <Card` (except we split by <Card)
      // So we just find `</Card>` and keep everything after it.
      const endIdx = part.indexOf('</Card>');
      if (endIdx !== -1) {
        newContent += part.substring(endIdx + 7);
      } else {
        // If no </Card> found, just restore it? Should not happen for these cards.
        newContent += '<Card className="cursor-pointer' + part;
      }
      cardsRemoved++;
    }
  } else {
    newContent += '<Card className="cursor-pointer' + part;
  }
}

fs.writeFileSync(target, newContent);
console.log(`Removed ${cardsRemoved} cards from admin/page.tsx`);

// Now delete the folders in src/app/(app)/admin/
const adminDir = path.join(__dirname, '..', 'src/app/(app)/admin');
const dirs = fs.readdirSync(adminDir, { withFileTypes: true })
  .filter(dirent => dirent.isDirectory())
  .map(dirent => dirent.name);

let dirsDeleted = 0;
for (const dir of dirs) {
  if (!keepRoutes.has(dir) && dir !== 'page.tsx') {
    const dirPath = path.join(adminDir, dir);
    fs.rmSync(dirPath, { recursive: true, force: true });
    dirsDeleted++;
  }
}

console.log(`Deleted ${dirsDeleted} junk directories from admin/`);
