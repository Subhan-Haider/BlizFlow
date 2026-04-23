import { NextRequest, NextResponse } from 'next/server';
import { adminApp, adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';

// POST - Seed all default data into Firestore
export async function POST(request: NextRequest) {
  try {
    if (!adminApp || !adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized. Please check your service account configuration.' },
        { status: 500 }
      );
    }

    const results: Record<string, { seeded: number; skipped: number; errors: number }> = {};

    // 1. Seed Subscription Plans
    results.subscriptionPlans = await seedSubscriptionPlans(adminDb);

    // 2. Seed System Settings
    results.systemSettings = await seedSystemSettings(adminDb);

    // 3. Seed Email Templates
    results.emailTemplates = await seedEmailTemplates(adminDb);

    // 4. Seed Default Add-ons
    results.addons = await seedAddons(adminDb);

    // 5. Seed Plan Features
    results.planFeatures = await seedPlanFeatures(adminDb);

    // 6. Seed Help Articles
    results.helpArticles = await seedHelpArticles(adminDb);

    // Calculate totals
    const totals = {
      seeded: Object.values(results).reduce((sum, r) => sum + r.seeded, 0),
      skipped: Object.values(results).reduce((sum, r) => sum + r.skipped, 0),
      errors: Object.values(results).reduce((sum, r) => sum + r.errors, 0),
    };

    return NextResponse.json({
      success: true,
      message: `Seeded ${totals.seeded} documents (${totals.skipped} skipped, ${totals.errors} errors)`,
      results,
      totals,
    });
  } catch (error: any) {
    console.error('Error seeding data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to seed data' },
      { status: 500 }
    );
  }
}

// ... existing helper functions implementation ...
// To save space and time, I'm just correcting the imports and main function logic as helpers are pure firestore ops.
// Wait, I need to include the helper functions otherwise I break the file.

// Seed Subscription Plans
async function seedSubscriptionPlans(db: FirebaseFirestore.Firestore) {
  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      currency: 'USD',
      interval: 'month',
      features: [
        'Up to 5 invoices/month',
        'Basic reporting',
        'Email support',
        '1 user',
      ],
      limits: {
        invoices: 5,
        clients: 10,
        products: 20,
        storage: 100, // MB
        staff: 0,
      },
      enabled: true,
      order: 0,
    },
    {
      id: 'basic',
      name: 'Basic',
      price: 9.99,
      currency: 'USD',
      interval: 'month',
      features: [
        'Up to 50 invoices/month',
        'Basic reporting',
        'Email support',
        '1 staff member',
        'Expense tracking',
      ],
      limits: {
        invoices: 50,
        clients: 100,
        products: 100,
        storage: 500, // MB
        staff: 1,
      },
      enabled: true,
      order: 1,
    },
    {
      id: 'standard',
      name: 'Standard',
      price: 29.99,
      currency: 'USD',
      interval: 'month',
      features: [
        'Unlimited invoices',
        'Advanced reporting',
        'Priority support',
        '3 staff members',
        'Expense tracking',
        'POS system',
        'CRM',
      ],
      limits: {
        invoices: -1, // Unlimited
        clients: -1,
        products: -1,
        storage: 2000, // MB
        staff: 3,
      },
      enabled: true,
      order: 2,
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 79.99,
      currency: 'USD',
      interval: 'month',
      features: [
        'Everything in Standard',
        'Unlimited staff',
        'White-label branding',
        'API access',
        'Dedicated support',
        'Custom integrations',
      ],
      limits: {
        invoices: -1,
        clients: -1,
        products: -1,
        storage: 10000, // MB
        staff: -1, // Unlimited
      },
      enabled: true,
      order: 3,
    },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  for (const plan of plans) {
    try {
      const docRef = db.collection('subscriptionPlans').doc(plan.id);
      const doc = await docRef.get();

      if (doc.exists) {
        skipped++;
        continue;
      }

      await docRef.set({
        ...plan,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding plan ${plan.id}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// Seed System Settings
async function seedSystemSettings(db: FirebaseFirestore.Firestore) {
  const settings = [
    {
      id: 'general',
      appName: 'BlizFlow',
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online',
      supportEmail: 'support@blizflow.online',
      timezone: 'UTC',
      currency: 'USD',
      dateFormat: 'MM/DD/YYYY',
    },
    {
      id: 'subscriptionVisibility',
      showPricing: true,
      showFreePlan: true,
      showTrialOption: true,
      trialDays: 14,
    },
    {
      id: 'freeSubscription',
      enabled: true,
      features: {
        invoices: { enabled: true, limit: 5 },
        clients: { enabled: true, limit: 10 },
        products: { enabled: true, limit: 20 },
        expenses: { enabled: true, limit: 10 },
        staff: { enabled: false, limit: 0 },
        pos: { enabled: false },
        crm: { enabled: false },
        reports: { enabled: true, limit: 3 },
      },
    },
    {
      id: 'subscriptionLimits',
      basic: { staff: 1, invoices: 50, clients: 100, products: 100 },
      standard: { staff: 3, invoices: -1, clients: -1, products: -1 },
      premium: { staff: -1, invoices: -1, clients: -1, products: -1 },
    },
    {
      id: 'emailSettings',
      fromName: 'BlizFlow',
      fromEmail: 'noreply@blizflow.online',
      replyTo: 'support@blizflow.online',
    },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  for (const setting of settings) {
    try {
      const docRef = db.collection('systemSettings').doc(setting.id);
      const doc = await docRef.get();

      if (doc.exists) {
        skipped++;
        continue;
      }

      await docRef.set({
        ...setting,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding setting ${setting.id}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// Seed Email Templates
async function seedEmailTemplates(db: FirebaseFirestore.Firestore) {
  const templates = [
    {
      id: 'welcome',
      name: 'Welcome Email',
      subject: 'Welcome to {{appName}}!',
      body: `<h1>Welcome to {{appName}}!</h1>
<p>Hi {{userName}},</p>
<p>Thank you for joining {{appName}}. We're excited to have you on board!</p>
<p>Get started by:</p>
<ul>
  <li>Creating your first invoice</li>
  <li>Adding your clients</li>
  <li>Setting up your business profile</li>
</ul>
<p>If you have any questions, feel free to reach out to our support team.</p>
<p>Best regards,<br>The {{appName}} Team</p>`,
      variables: ['appName', 'userName', 'userEmail'],
      category: 'onboarding',
      enabled: true,
    },
    {
      id: 'invoice',
      name: 'Invoice Email',
      subject: 'Invoice #{{invoiceNumber}} from {{businessName}}',
      body: `<h1>Invoice #{{invoiceNumber}}</h1>
<p>Hi {{clientName}},</p>
<p>Please find attached your invoice from {{businessName}}.</p>
<p><strong>Amount Due:</strong> {{currency}}{{amount}}</p>
<p><strong>Due Date:</strong> {{dueDate}}</p>
<p>You can view and pay this invoice online:</p>
<a href="{{invoiceLink}}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">View Invoice</a>
<p>Thank you for your business!</p>
<p>Best regards,<br>{{businessName}}</p>`,
      variables: ['invoiceNumber', 'businessName', 'clientName', 'currency', 'amount', 'dueDate', 'invoiceLink'],
      category: 'billing',
      enabled: true,
    },
    {
      id: 'staff_invitation',
      name: 'Staff Invitation',
      subject: "You've been invited to join {{businessName}}",
      body: `<h1>You're Invited!</h1>
<p>Hi,</p>
<p>You've been invited to join {{businessName}} as a {{role}}.</p>
<p><strong>Your login credentials:</strong></p>
<p>Email: {{email}}<br>Password: {{password}}</p>
<p>Click the button below to accept the invitation and get started:</p>
<a href="{{acceptLink}}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">Accept Invitation</a>
<p>If you didn't expect this invitation, you can safely ignore this email.</p>
<p>Best regards,<br>{{businessName}}</p>`,
      variables: ['businessName', 'role', 'email', 'password', 'acceptLink'],
      category: 'invitations',
      enabled: true,
    },
    {
      id: 'password_reset',
      name: 'Password Reset',
      subject: 'Reset your {{appName}} password',
      body: `<h1>Password Reset Request</h1>
<p>Hi {{userName}},</p>
<p>We received a request to reset your password. Click the button below to create a new password:</p>
<a href="{{resetLink}}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">Reset Password</a>
<p>This link will expire in 1 hour.</p>
<p>If you didn't request this, you can safely ignore this email.</p>
<p>Best regards,<br>The {{appName}} Team</p>`,
      variables: ['appName', 'userName', 'resetLink'],
      category: 'security',
      enabled: true,
    },
    {
      id: 'otp_verification',
      name: 'OTP Verification',
      subject: 'Your {{appName}} verification code',
      body: `<h1>Verification Code</h1>
<p>Hi,</p>
<p>Your verification code is:</p>
<div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px; background: #f3f4f6; border-radius: 8px; text-align: center;">{{otp}}</div>
<p>This code will expire in 10 minutes.</p>
<p>If you didn't request this code, please ignore this email.</p>
<p>Best regards,<br>The {{appName}} Team</p>`,
      variables: ['appName', 'otp'],
      category: 'security',
      enabled: true,
    },
    {
      id: 'payslip',
      name: 'Pay Slip Notification',
      subject: 'Your Pay Slip for {{payPeriod}}',
      body: `<h1>Pay Slip</h1>
<p>Hi {{employeeName}},</p>
<p>Your pay slip for {{payPeriod}} is now available.</p>
<p><strong>Net Pay:</strong> {{currency}}{{netPay}}</p>
<p>You can view and download your full pay slip in the Employee Portal:</p>
<a href="{{portalLink}}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;">View Pay Slip</a>
<p>Best regards,<br>{{businessName}}</p>`,
      variables: ['employeeName', 'payPeriod', 'currency', 'netPay', 'portalLink', 'businessName'],
      category: 'payroll',
      enabled: true,
    },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  for (const template of templates) {
    try {
      const docRef = db.collection('emailTemplates').doc(template.id);
      const doc = await docRef.get();

      if (doc.exists) {
        skipped++;
        continue;
      }

      await docRef.set({
        ...template,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding template ${template.id}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// Seed Default Add-ons
async function seedAddons(db: FirebaseFirestore.Firestore) {
  const addons = [
    {
      name: 'Attendance Tracker',
      slug: 'attendance-tracker',
      description: 'Track employee attendance with check-in/check-out, breaks, and reports.',
      category: 'hr',
      price: 0,
      pricingType: 'free',
      icon: '📍',
      features: ['Check-in/Check-out', 'Break tracking', 'Attendance reports', 'Location tracking'],
      enabled: true,
      featured: true,
    },
    {
      name: 'Employee Portal',
      slug: 'employee-portal',
      description: 'Self-service portal for employees to view pay slips, request time off, and more.',
      category: 'hr',
      price: 0,
      pricingType: 'free',
      icon: '👤',
      features: ['View pay slips', 'Time off requests', 'Training progress', 'Profile management'],
      enabled: true,
      featured: true,
    },
    {
      name: 'Payroll Management',
      slug: 'payroll-management',
      description: 'Complete payroll solution with tax calculations, pay slip generation, and more.',
      category: 'hr',
      price: 19.99,
      pricingType: 'monthly',
      icon: '💰',
      features: ['Salary management', 'Tax calculations', 'Pay slip generation', 'Payroll reports'],
      enabled: true,
      featured: true,
    },
    {
      name: 'POS System',
      slug: 'pos-system',
      description: 'Point of Sale system with inventory, receipts, and payment processing.',
      category: 'sales',
      price: 14.99,
      pricingType: 'monthly',
      icon: '🛒',
      features: ['Product catalog', 'Receipt printing', 'Payment processing', 'Daily reports'],
      enabled: true,
      featured: true,
    },
    {
      name: 'CRM',
      slug: 'crm',
      description: 'Customer Relationship Management with leads, deals, and pipeline management.',
      category: 'sales',
      price: 9.99,
      pricingType: 'monthly',
      icon: '🤝',
      features: ['Lead management', 'Deal pipeline', 'Contact management', 'Activity tracking'],
      enabled: true,
      featured: false,
    },
    {
      name: 'Inventory Management',
      slug: 'inventory-management',
      description: 'Track stock levels, manage suppliers, and automate reordering.',
      category: 'operations',
      price: 9.99,
      pricingType: 'monthly',
      icon: '📦',
      features: ['Stock tracking', 'Low stock alerts', 'Supplier management', 'Barcode scanning'],
      enabled: true,
      featured: false,
    },
    {
      name: 'Training & Development',
      slug: 'training-development',
      description: 'Manage employee training programs, certifications, and skill development.',
      category: 'hr',
      price: 0,
      pricingType: 'free',
      icon: '📚',
      features: ['Training programs', 'Certifications', 'Progress tracking', 'Skills matrix'],
      enabled: true,
      featured: false,
    },
    {
      name: 'Document Scanner',
      slug: 'document-scanner',
      description: 'Scan and digitize receipts, invoices, and other business documents.',
      category: 'utilities',
      price: 0,
      pricingType: 'free',
      icon: '📄',
      features: ['OCR scanning', 'Auto-categorization', 'Cloud storage', 'Search documents'],
      enabled: true,
      featured: false,
    },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  // Check existing by slug
  const existingSnapshot = await db.collection('addons').get();
  const existingSlugs = new Set<string>();
  existingSnapshot.docs.forEach(doc => {
    const data = doc.data();
    if (data.slug) existingSlugs.add(data.slug);
  });

  for (const addon of addons) {
    try {
      if (existingSlugs.has(addon.slug)) {
        skipped++;
        continue;
      }

      await db.collection('addons').add({
        ...addon,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding addon ${addon.slug}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// Seed Plan Features
async function seedPlanFeatures(db: FirebaseFirestore.Firestore) {
  const features = [
    { id: 'invoicing', name: 'Invoicing', description: 'Create and send professional invoices', plans: ['free', 'basic', 'standard', 'premium'] },
    { id: 'expenses', name: 'Expense Tracking', description: 'Track business expenses', plans: ['basic', 'standard', 'premium'] },
    { id: 'clients', name: 'Client Management', description: 'Manage client database', plans: ['free', 'basic', 'standard', 'premium'] },
    { id: 'products', name: 'Product Catalog', description: 'Manage products and services', plans: ['free', 'basic', 'standard', 'premium'] },
    { id: 'reports', name: 'Reports', description: 'Business reports and analytics', plans: ['basic', 'standard', 'premium'] },
    { id: 'pos', name: 'Point of Sale', description: 'POS system for retail', plans: ['standard', 'premium'] },
    { id: 'crm', name: 'CRM', description: 'Customer relationship management', plans: ['standard', 'premium'] },
    { id: 'payroll', name: 'Payroll', description: 'Employee payroll management', plans: ['standard', 'premium'] },
    { id: 'staff', name: 'Staff Management', description: 'Invite and manage staff members', plans: ['basic', 'standard', 'premium'] },
    { id: 'api', name: 'API Access', description: 'Access to REST API', plans: ['premium'] },
    { id: 'whitelabel', name: 'White-label', description: 'Custom branding', plans: ['premium'] },
    { id: 'integrations', name: 'Integrations', description: 'Third-party integrations', plans: ['standard', 'premium'] },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  for (const feature of features) {
    try {
      const docRef = db.collection('planFeatures').doc(feature.id);
      const doc = await docRef.get();

      if (doc.exists) {
        skipped++;
        continue;
      }

      await docRef.set({
        ...feature,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding feature ${feature.id}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// Seed Help Articles
async function seedHelpArticles(db: FirebaseFirestore.Firestore) {
  const articles = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      category: 'basics',
      content: 'Welcome to BlizFlow! This guide will help you set up your account and start using the platform.',
      order: 1,
    },
    {
      id: 'create-invoice',
      title: 'How to Create an Invoice',
      category: 'invoicing',
      content: 'Learn how to create professional invoices in just a few clicks.',
      order: 2,
    },
    {
      id: 'manage-clients',
      title: 'Managing Clients',
      category: 'clients',
      content: 'Tips for organizing and managing your client database.',
      order: 3,
    },
    {
      id: 'invite-staff',
      title: 'Inviting Staff Members',
      category: 'team',
      content: 'Learn how to invite staff members and set their permissions.',
      order: 4,
    },
    {
      id: 'payment-methods',
      title: 'Setting Up Payment Methods',
      category: 'billing',
      content: 'Configure payment methods to accept online payments.',
      order: 5,
    },
  ];

  let seeded = 0, skipped = 0, errors = 0;

  for (const article of articles) {
    try {
      const docRef = db.collection('helpArticles').doc(article.id);
      const doc = await docRef.get();

      if (doc.exists) {
        skipped++;
        continue;
      }

      await docRef.set({
        ...article,
        published: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error(`Error seeding article ${article.id}:`, e);
      errors++;
    }
  }

  return { seeded, skipped, errors };
}

// GET - Check what data exists
export async function GET() {
  try {
    if (!adminApp || !adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const collections = [
      'subscriptionPlans',
      'systemSettings',
      'emailTemplates',
      'addons',
      'planFeatures',
      'helpArticles',
    ];

    const counts: Record<string, number> = {};

    for (const col of collections) {
      const snapshot = await adminDb.collection(col).get();
      counts[col] = snapshot.size;
    }

    return NextResponse.json({
      success: true,
      collections: counts,
      message: 'Use POST to seed missing data',
    });
  } catch (error: any) {
    console.error('Error checking data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to check data' },
      { status: 500 }
    );
  }
}
