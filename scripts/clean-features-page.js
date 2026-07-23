const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'src/app/(app)/admin/features/page.tsx');
let content = fs.readFileSync(target, 'utf8');

// Replace features state
const newFeaturesState = `  const [features, setFeatures] = useState({
    // Core Features
    invoices: { enabled: true, locked: false },
    orders: { enabled: true, locked: false },
    inventory: { enabled: true, locked: false },
    customers: { enabled: true, locked: false },
    staff: { enabled: true, locked: false },
    analytics: { enabled: true, locked: false },

    // Payments
    stripe: { enabled: true, locked: false },

    // Security
    twoFactorAuth: { enabled: true, locked: false },
  });`;

content = content.replace(/const \[features, setFeatures\] = useState\(\{[\s\S]*?\}\);/, newFeaturesState);

// Replace featureCategories array
const newFeatureCategories = `  const featureCategories = [
    {
      title: 'Core Features',
      features: [
        { key: 'invoices', label: 'Invoices', icon: '📄' },
        { key: 'orders', label: 'Orders', icon: '📦' },
        { key: 'inventory', label: 'Inventory', icon: '📊' },
        { key: 'customers', label: 'Customers', icon: '👥' },
        { key: 'staff', label: 'Staff Management', icon: '👔' },
        { key: 'analytics', label: 'Analytics', icon: '📈' },
      ],
    },
    {
      title: 'Payments',
      features: [
        { key: 'stripe', label: 'Stripe', icon: '💳' },
      ],
    },
    {
      title: 'Security',
      features: [
        { key: 'twoFactorAuth', label: 'Two-Factor Authentication', icon: '🔐' },
      ],
    },
  ];`;

content = content.replace(/const featureCategories = \[[\s\S]*?\];/, newFeatureCategories);

fs.writeFileSync(target, content);
console.log('Cleaned admin features page');
