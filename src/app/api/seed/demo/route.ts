import { NextRequest, NextResponse } from 'next/server';
import { adminApp, adminDb } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase-admin/firestore';

// POST - Seed demo data for a specific user
export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId is required' },
        { status: 400 }
      );
    }

    if (!adminApp || !adminDb) {
      return NextResponse.json(
        { success: false, error: 'Firebase Admin not initialized' },
        { status: 500 }
      );
    }

    const results: Record<string, { seeded: number; errors: number }> = {};

    // 1. Seed demo clients
    results.clients = await seedDemoClients(adminDb, userId);

    // 2. Seed demo products
    results.products = await seedDemoProducts(adminDb, userId);

    // 3. Seed demo invoices
    results.invoices = await seedDemoInvoices(adminDb, userId);

    // 4. Seed demo employees
    results.employees = await seedDemoEmployees(adminDb, userId);

    // 5. Seed demo expenses
    results.expenses = await seedDemoExpenses(adminDb, userId);

    // Calculate totals
    const totals = {
      seeded: Object.values(results).reduce((sum, r) => sum + r.seeded, 0),
      errors: Object.values(results).reduce((sum, r) => sum + r.errors, 0),
    };

    return NextResponse.json({
      success: true,
      message: `Seeded ${totals.seeded} demo documents for user ${userId}`,
      results,
      totals,
    });
  } catch (error: any) {
    console.error('Error seeding demo data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to seed demo data' },
      { status: 500 }
    );
  }
}

async function seedDemoClients(db: FirebaseFirestore.Firestore, userId: string) {
  // ... existing implementation remains conceptually same, just ensuring types exist ...
  // Re-declaring data for completeness since previous file read showed hardcoded data
  const clients = [
    {
      name: 'Acme Corporation',
      email: 'contact@acmecorp.com',
      phone: '+1 (555) 123-4567',
      address: '123 Business Ave, New York, NY 10001',
      company: 'Acme Corporation',
      taxId: 'US-123456789',
      notes: 'VIP client - handles bulk orders',
    },
    {
      name: 'TechStart Inc',
      email: 'hello@techstart.io',
      phone: '+1 (555) 234-5678',
      address: '456 Innovation Blvd, San Francisco, CA 94102',
      company: 'TechStart Inc',
      taxId: 'US-987654321',
      notes: 'Startup client - monthly retainer',
    },
    {
      name: 'Global Trading Co',
      email: 'orders@globaltrading.com',
      phone: '+1 (555) 345-6789',
      address: '789 Commerce St, Chicago, IL 60601',
      company: 'Global Trading Co',
      taxId: 'US-456789123',
      notes: 'International shipping required',
    },
    {
      name: 'Sarah Johnson',
      email: 'sarah.j@email.com',
      phone: '+1 (555) 456-7890',
      address: '321 Oak Street, Los Angeles, CA 90001',
      company: '',
      taxId: '',
      notes: 'Individual client - referral from Acme',
    },
    {
      name: 'Metro Services LLC',
      email: 'billing@metroservices.com',
      phone: '+1 (555) 567-8901',
      address: '555 Main St, Houston, TX 77001',
      company: 'Metro Services LLC',
      taxId: 'US-789123456',
      notes: 'Net 30 payment terms',
    },
  ];

  let seeded = 0, errors = 0;

  for (const client of clients) {
    try {
      await db.collection('clients').add({
        ...client,
        userId,
        status: 'active',
        totalInvoices: 0,
        totalRevenue: 0,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error('Error seeding client:', e);
      errors++;
    }
  }

  return { seeded, errors };
}

async function seedDemoProducts(db: FirebaseFirestore.Firestore, userId: string) {
  const products = [
    {
      name: 'Web Development Service',
      description: 'Custom website development with responsive design',
      price: 5000,
      unit: 'project',
      category: 'Services',
      sku: 'SVC-WEB-001',
      taxable: true,
    },
    {
      name: 'Monthly Maintenance',
      description: 'Website maintenance and updates package',
      price: 500,
      unit: 'month',
      category: 'Services',
      sku: 'SVC-MAINT-001',
      taxable: true,
    },
    {
      name: 'Consulting Hour',
      description: 'Professional consulting services',
      price: 150,
      unit: 'hour',
      category: 'Services',
      sku: 'SVC-CONSULT-001',
      taxable: true,
    },
    {
      name: 'Premium Widget',
      description: 'High-quality widget for various applications',
      price: 99.99,
      unit: 'piece',
      category: 'Products',
      sku: 'PRD-WIDGET-001',
      stock: 150,
      taxable: true,
    },
    {
      name: 'Pro Software License',
      description: 'Annual software license subscription',
      price: 299,
      unit: 'license',
      category: 'Software',
      sku: 'SW-LICENSE-001',
      taxable: false,
    },
    {
      name: 'Training Session',
      description: '2-hour training session on platform usage',
      price: 350,
      unit: 'session',
      category: 'Services',
      sku: 'SVC-TRAIN-001',
      taxable: true,
    },
  ];

  let seeded = 0, errors = 0;

  for (const product of products) {
    try {
      await db.collection('products').add({
        ...product,
        userId,
        status: 'active',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error('Error seeding product:', e);
      errors++;
    }
  }

  return { seeded, errors };
}

async function seedDemoInvoices(db: FirebaseFirestore.Firestore, userId: string) {
  const now = new Date();
  const invoices = [
    {
      invoiceNumber: 'INV-2024-001',
      clientName: 'Acme Corporation',
      clientEmail: 'contact@acmecorp.com',
      items: [
        { name: 'Web Development Service', quantity: 1, price: 5000 },
        { name: 'Monthly Maintenance', quantity: 3, price: 500 },
      ],
      subtotal: 6500,
      tax: 650,
      total: 7150,
      status: 'paid',
      paidAt: Timestamp.fromDate(new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)),
    },
    {
      invoiceNumber: 'INV-2024-002',
      clientName: 'TechStart Inc',
      clientEmail: 'hello@techstart.io',
      items: [
        { name: 'Consulting Hour', quantity: 10, price: 150 },
        { name: 'Training Session', quantity: 2, price: 350 },
      ],
      subtotal: 2200,
      tax: 220,
      total: 2420,
      status: 'pending',
      dueDate: Timestamp.fromDate(new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000)),
    },
    {
      invoiceNumber: 'INV-2024-003',
      clientName: 'Global Trading Co',
      clientEmail: 'orders@globaltrading.com',
      items: [
        { name: 'Premium Widget', quantity: 50, price: 99.99 },
      ],
      subtotal: 4999.50,
      tax: 499.95,
      total: 5499.45,
      status: 'sent',
      dueDate: Timestamp.fromDate(new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)),
    },
    {
      invoiceNumber: 'INV-2024-004',
      clientName: 'Sarah Johnson',
      clientEmail: 'sarah.j@email.com',
      items: [
        { name: 'Web Development Service', quantity: 1, price: 5000 },
      ],
      subtotal: 5000,
      tax: 500,
      total: 5500,
      status: 'overdue',
      dueDate: Timestamp.fromDate(new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)),
    },
  ];

  let seeded = 0, errors = 0;

  for (const invoice of invoices) {
    try {
      await db.collection('invoices').add({
        ...invoice,
        userId,
        currency: 'USD',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error('Error seeding invoice:', e);
      errors++;
    }
  }

  return { seeded, errors };
}

async function seedDemoEmployees(db: FirebaseFirestore.Firestore, userId: string) {
  const employees = [
    {
      firstName: 'John',
      lastName: 'Smith',
      email: 'john.smith@company.com',
      phone: '+1 (555) 111-2222',
      position: 'Senior Developer',
      department: 'Engineering',
      employmentType: 'full-time',
      salary: 85000,
      payFrequency: 'monthly',
      hireDate: Timestamp.fromDate(new Date('2022-03-15')),
      status: 'active',
    },
    {
      firstName: 'Emily',
      lastName: 'Davis',
      email: 'emily.davis@company.com',
      phone: '+1 (555) 222-3333',
      position: 'Project Manager',
      department: 'Operations',
      employmentType: 'full-time',
      salary: 75000,
      payFrequency: 'monthly',
      hireDate: Timestamp.fromDate(new Date('2021-08-01')),
      status: 'active',
    },
    {
      firstName: 'Michael',
      lastName: 'Chen',
      email: 'michael.chen@company.com',
      phone: '+1 (555) 333-4444',
      position: 'Sales Representative',
      department: 'Sales',
      employmentType: 'full-time',
      salary: 55000,
      payFrequency: 'bi-weekly',
      hireDate: Timestamp.fromDate(new Date('2023-01-10')),
      status: 'active',
    },
    {
      firstName: 'Amanda',
      lastName: 'Rodriguez',
      email: 'amanda.r@company.com',
      phone: '+1 (555) 444-5555',
      position: 'Marketing Specialist',
      department: 'Marketing',
      employmentType: 'part-time',
      salary: 35000,
      payFrequency: 'monthly',
      hireDate: Timestamp.fromDate(new Date('2023-06-20')),
      status: 'active',
    },
    {
      firstName: 'David',
      lastName: 'Kim',
      email: 'david.kim@company.com',
      phone: '+1 (555) 555-6666',
      position: 'Accountant',
      department: 'Finance',
      employmentType: 'full-time',
      salary: 65000,
      payFrequency: 'monthly',
      hireDate: Timestamp.fromDate(new Date('2020-11-05')),
      status: 'active',
    },
  ];

  let seeded = 0, errors = 0;

  for (const employee of employees) {
    try {
      await db.collection('payrollEmployees').add({
        ...employee,
        userId,
        employeeId: `EMP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error('Error seeding employee:', e);
      errors++;
    }
  }

  return { seeded, errors };
}

async function seedDemoExpenses(db: FirebaseFirestore.Firestore, userId: string) {
  const now = new Date();
  const expenses = [
    {
      description: 'Office Supplies',
      amount: 245.50,
      category: 'Office',
      vendor: 'Staples',
      date: Timestamp.fromDate(new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'credit_card',
      receipt: true,
    },
    {
      description: 'Software Subscription',
      amount: 49.99,
      category: 'Software',
      vendor: 'Adobe',
      date: Timestamp.fromDate(new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'credit_card',
      receipt: true,
      recurring: true,
    },
    {
      description: 'Business Lunch',
      amount: 89.75,
      category: 'Meals',
      vendor: 'The Capital Grille',
      date: Timestamp.fromDate(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'credit_card',
      receipt: true,
      notes: 'Client meeting with Acme Corp',
    },
    {
      description: 'Internet Service',
      amount: 150.00,
      category: 'Utilities',
      vendor: 'Comcast Business',
      date: Timestamp.fromDate(new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'bank_transfer',
      receipt: true,
      recurring: true,
    },
    {
      description: 'Marketing Ads',
      amount: 500.00,
      category: 'Marketing',
      vendor: 'Google Ads',
      date: Timestamp.fromDate(new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'credit_card',
      receipt: true,
    },
    {
      description: 'Office Rent',
      amount: 2500.00,
      category: 'Rent',
      vendor: 'ABC Property Management',
      date: Timestamp.fromDate(new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)),
      paymentMethod: 'bank_transfer',
      receipt: true,
      recurring: true,
    },
  ];

  let seeded = 0, errors = 0;

  for (const expense of expenses) {
    try {
      await db.collection('expenses').add({
        ...expense,
        userId,
        status: 'approved',
        currency: 'USD',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      seeded++;
    } catch (e) {
      console.error('Error seeding expense:', e);
      errors++;
    }
  }

  return { seeded, errors };
}
