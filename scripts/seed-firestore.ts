/**
 * Firestore Data Seeding Script
 * 
 * This script seeds default data into Firestore including:
 * - Subscription plans
 * - System settings
 * - Email templates
 * - Default add-ons
 * - Plan features
 * - Help articles
 * 
 * Usage:
 *   npx ts-node scripts/seed-firestore.ts
 *   
 * Or with npm script:
 *   npm run seed
 */

import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';

// Initialize Firebase Admin
const serviceAccountPath = path.join(process.cwd(), 'service-account-key.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('❌ service-account-key.json not found in project root');
  console.log('Please download your Firebase service account key and place it in the project root.');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf-8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// Subscription Plans
const subscriptionPlans = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    currency: 'USD',
    interval: 'month',
    features: ['Up to 5 invoices/month', 'Basic reporting', 'Email support', '1 user'],
    limits: { invoices: 5, clients: 10, products: 20, storage: 100, staff: 0 },
    enabled: true,
    order: 0,
  },
  {
    id: 'basic',
    name: 'Basic',
    price: 9.99,
    currency: 'USD',
    interval: 'month',
    features: ['Up to 50 invoices/month', 'Basic reporting', 'Email support', '1 staff member', 'Expense tracking'],
    limits: { invoices: 50, clients: 100, products: 100, storage: 500, staff: 1 },
    enabled: true,
    order: 1,
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 29.99,
    currency: 'USD',
    interval: 'month',
    features: ['Unlimited invoices', 'Advanced reporting', 'Priority support', '3 staff members', 'Expense tracking', 'POS system', 'CRM'],
    limits: { invoices: -1, clients: -1, products: -1, storage: 2000, staff: 3 },
    enabled: true,
    order: 2,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 79.99,
    currency: 'USD',
    interval: 'month',
    features: ['Everything in Standard', 'Unlimited staff', 'White-label branding', 'API access', 'Dedicated support', 'Custom integrations'],
    limits: { invoices: -1, clients: -1, products: -1, storage: 10000, staff: -1 },
    enabled: true,
    order: 3,
  },
];

// System Settings
const systemSettings = [
  { id: 'general', appName: 'BizFlow', supportEmail: 'support@bizflow.com', timezone: 'UTC', currency: 'USD', dateFormat: 'MM/DD/YYYY' },
  { id: 'subscriptionVisibility', showPricing: true, showFreePlan: true, showTrialOption: true, trialDays: 14 },
  { id: 'freeSubscription', enabled: true, features: { invoices: { enabled: true, limit: 5 }, clients: { enabled: true, limit: 10 } } },
];

// Email Templates
const emailTemplates = [
  {
    id: 'welcome',
    name: 'Welcome Email',
    subject: 'Welcome to {{appName}}!',
    body: '<h1>Welcome to {{appName}}!</h1><p>Hi {{userName}},</p><p>Thank you for joining!</p>',
    variables: ['appName', 'userName', 'userEmail'],
    category: 'onboarding',
    enabled: true,
  },
  {
    id: 'invoice',
    name: 'Invoice Email',
    subject: 'Invoice #{{invoiceNumber}} from {{businessName}}',
    body: '<h1>Invoice #{{invoiceNumber}}</h1><p>Amount Due: {{currency}}{{amount}}</p>',
    variables: ['invoiceNumber', 'businessName', 'clientName', 'currency', 'amount', 'dueDate', 'invoiceLink'],
    category: 'billing',
    enabled: true,
  },
  {
    id: 'staff_invitation',
    name: 'Staff Invitation',
    subject: "You've been invited to join {{businessName}}",
    body: '<h1>You\'re Invited!</h1><p>Join {{businessName}} as a {{role}}.</p>',
    variables: ['businessName', 'role', 'email', 'password', 'acceptLink'],
    category: 'invitations',
    enabled: true,
  },
];

// Add-ons
const addons = [
  { name: 'Attendance Tracker', slug: 'attendance-tracker', description: 'Track employee attendance', category: 'hr', price: 0, pricingType: 'free', icon: '📍', enabled: true },
  { name: 'Employee Portal', slug: 'employee-portal', description: 'Self-service employee portal', category: 'hr', price: 0, pricingType: 'free', icon: '👤', enabled: true },
  { name: 'Payroll Management', slug: 'payroll-management', description: 'Complete payroll solution', category: 'hr', price: 19.99, pricingType: 'monthly', icon: '💰', enabled: true },
  { name: 'POS System', slug: 'pos-system', description: 'Point of Sale system', category: 'sales', price: 14.99, pricingType: 'monthly', icon: '🛒', enabled: true },
  { name: 'CRM', slug: 'crm', description: 'Customer relationship management', category: 'sales', price: 9.99, pricingType: 'monthly', icon: '🤝', enabled: true },
];

// Plan Features
const planFeatures = [
  { id: 'invoicing', name: 'Invoicing', description: 'Create and send invoices', plans: ['free', 'basic', 'standard', 'premium'] },
  { id: 'expenses', name: 'Expense Tracking', description: 'Track business expenses', plans: ['basic', 'standard', 'premium'] },
  { id: 'clients', name: 'Client Management', description: 'Manage client database', plans: ['free', 'basic', 'standard', 'premium'] },
  { id: 'reports', name: 'Reports', description: 'Business reports', plans: ['basic', 'standard', 'premium'] },
  { id: 'pos', name: 'Point of Sale', description: 'POS system', plans: ['standard', 'premium'] },
  { id: 'crm', name: 'CRM', description: 'Customer relationship management', plans: ['standard', 'premium'] },
  { id: 'staff', name: 'Staff Management', description: 'Manage staff members', plans: ['basic', 'standard', 'premium'] },
  { id: 'api', name: 'API Access', description: 'REST API access', plans: ['premium'] },
];

// Help Articles
const helpArticles = [
  { id: 'getting-started', title: 'Getting Started', category: 'basics', content: 'Welcome guide...', order: 1 },
  { id: 'create-invoice', title: 'How to Create an Invoice', category: 'invoicing', content: 'Invoice creation guide...', order: 2 },
  { id: 'invite-staff', title: 'Inviting Staff Members', category: 'team', content: 'Staff invitation guide...', order: 3 },
];

async function seedCollection(collectionName: string, items: any[], useDocId = false) {
  console.log(`\n📦 Seeding ${collectionName}...`);
  let seeded = 0, skipped = 0, errors = 0;

  // Check existing items for slug-based collections
  const existingSlugs = new Set<string>();
  if (collectionName === 'addons') {
    const snapshot = await db.collection(collectionName).get();
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.slug) existingSlugs.add(data.slug);
    });
  }

  for (const item of items) {
    try {
      if (useDocId && item.id) {
        const docRef = db.collection(collectionName).doc(item.id);
        const doc = await docRef.get();
        if (doc.exists) {
          skipped++;
          continue;
        }
        await docRef.set({ ...item, createdAt: admin.firestore.Timestamp.now(), updatedAt: admin.firestore.Timestamp.now() });
      } else if (collectionName === 'addons' && existingSlugs.has(item.slug)) {
        skipped++;
        continue;
      } else {
        await db.collection(collectionName).add({ ...item, createdAt: admin.firestore.Timestamp.now(), updatedAt: admin.firestore.Timestamp.now() });
      }
      seeded++;
    } catch (e: any) {
      console.error(`  ❌ Error: ${e.message}`);
      errors++;
    }
  }

  console.log(`  ✅ Seeded: ${seeded}, Skipped: ${skipped}, Errors: ${errors}`);
  return { seeded, skipped, errors };
}

async function main() {
  console.log('🌱 Starting Firestore data seeding...\n');
  console.log('=' .repeat(50));

  try {
    await seedCollection('subscriptionPlans', subscriptionPlans, true);
    await seedCollection('systemSettings', systemSettings, true);
    await seedCollection('emailTemplates', emailTemplates, true);
    await seedCollection('addons', addons, false);
    await seedCollection('planFeatures', planFeatures, true);
    await seedCollection('helpArticles', helpArticles, true);

    console.log('\n' + '='.repeat(50));
    console.log('✅ Firestore seeding complete!');
  } catch (error) {
    console.error('\n❌ Seeding failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

main();

