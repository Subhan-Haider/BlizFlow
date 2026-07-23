const fs = require('fs');
const path = require('path');

const tabsToExtract = [
  { source: 'content/page.tsx', target: 'ContentTab.tsx', name: 'ContentTab' },
  { source: 'promo-codes/page.tsx', target: 'PromoCodesTab.tsx', name: 'PromoCodesTab' },
  { source: 'settings/page.tsx', target: 'SettingsTab.tsx', name: 'SettingsTab' },
  { source: 'revenue/page.tsx', target: 'RevenueTab.tsx', name: 'RevenueTab' },
  { source: 'invoice-themes/page.tsx', target: 'InvoiceThemesTab.tsx', name: 'InvoiceThemesTab' },
  { source: 'subscriptions/page.tsx', target: 'SubscriptionsTab.tsx', name: 'SubscriptionsTab' },
  { source: 'free-subscription/page.tsx', target: 'FreeSubscriptionTab.tsx', name: 'FreeSubscriptionTab' },
  { source: 'subscription-limits/page.tsx', target: 'SubscriptionLimitsTab.tsx', name: 'SubscriptionLimitsTab' },
  { source: 'subscription-visibility/page.tsx', target: 'SubscriptionVisibilityTab.tsx', name: 'SubscriptionVisibilityTab' },
];

const adminDir = path.join(__dirname, '..', 'src', 'app', '(app)', 'admin');
const componentsDir = path.join(__dirname, '..', 'src', 'components', 'admin');

if (!fs.existsSync(componentsDir)) {
  fs.mkdirSync(componentsDir, { recursive: true });
}

tabsToExtract.forEach(tab => {
  const sourcePath = path.join(adminDir, tab.source);
  if (!fs.existsSync(sourcePath)) {
    console.log(`Missing source file: ${sourcePath}`);
    return;
  }

  let content = fs.readFileSync(sourcePath, 'utf8');

  // Convert to component
  content = content.replace(/export default function \w+\(\) \{/, `export function ${tab.name}({ user }: { user: any }) {`);
  
  // Remove user hook usage (since it's passed as prop)
  content = content.replace(/const { user } = useUser\(\);\n?/g, '');
  
  // Remove router
  content = content.replace(/const router = useRouter\(\);\n?/g, '');
  content = content.replace(/import \{ useRouter \} from 'next\/navigation';\n?/g, '');
  
  // Remove checkSuperAdmin logic
  content = content.replace(/const checkSuperAdmin = async \(\) => \{[\s\S]*?\}\n\s*};\n?/g, '');
  content = content.replace(/checkSuperAdmin\(\);\n?/g, '');
  content = content.replace(/import superAdminService from '@\/services\/superAdminService';\n?/g, '');
  content = content.replace(/const \[isSuperAdmin, setIsSuperAdmin\] = useState\(false\);\n?/g, '');
  
  // Remove back button
  content = content.replace(/<Link href="\/admin">[\s\S]*?<\/Link>/, '');
  content = content.replace(/import Link from 'next\/link';\n?/g, '');

  const targetPath = path.join(componentsDir, tab.target);
  fs.writeFileSync(targetPath, content);
  console.log(`Extracted ${tab.name}`);
});
