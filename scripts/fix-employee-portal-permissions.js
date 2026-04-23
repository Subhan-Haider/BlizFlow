/**
 * Fix Employee Portal Permissions Script
 *
 * This script grants all necessary employee portal permissions to all staff/customers
 * who belong to owners. Run this to fix the "Missing or insufficient permissions" error.
 *
 * Usage:
 * node scripts/fix-employee-portal-permissions.js
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  // Try to load service account from file first
  let serviceAccount;
  try {
    serviceAccount = require('../firebase-service-account.json');
    console.log('✅ Using Firebase service account from file');
  } catch (error) {
    console.log('⚠️  firebase-service-account.json not found, checking environment variables');

    // Check if we have all required environment variables
    const requiredEnvVars = [
      'FIREBASE_PROJECT_ID',
      'FIREBASE_PRIVATE_KEY',
      'FIREBASE_CLIENT_EMAIL'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    if (missingVars.length > 0) {
      console.error('❌ Missing required environment variables:', missingVars.join(', '));
      console.error('Please set up your Firebase service account credentials');
      process.exit(1);
    }

    serviceAccount = {
      type: "service_account",
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
      client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL
    };
    console.log('✅ Using Firebase service account from environment variables');
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id
  });
}

const db = admin.firestore();

// All employee portal permissions that should be granted
const EMPLOYEE_PORTAL_PERMISSIONS = [
  'employee_portal',
  'employee_portal_overview',
  'employee_portal_payslips',
  'employee_portal_trainings',
  'employee_portal_certifications',
  'employee_portal_timeoff',
  'employee_portal_profile',
  'employee_portal_announcements',
  'employee_portal_documents',
  'employee_portal_feedback',
  'employee_portal_support',
  'employee_portal_rewards'
];

/**
 * Get all users who are staff or customers (not owners)
 */
async function getAllStaffAndCustomers() {
  console.log('🔍 Finding all staff and customer users...');

  const usersRef = db.collection('users');
  const snapshot = await usersRef.where('role', 'in', ['staff', 'customer']).get();

  const users = [];
  snapshot.forEach(doc => {
    users.push({
      id: doc.id,
      ...doc.data()
    });
  });

  console.log(`✅ Found ${users.length} staff/customer users`);
  return users;
}

/**
 * Grant employee portal permissions to a specific user
 */
async function grantEmployeePortalPermissions(userId, ownerId) {
  try {
    const permissionsRef = db.collection('userPermissions').doc(userId);

    // Try to get the existing document
    const existingDoc = await permissionsRef.get();

    if (existingDoc.exists) {
      // Update existing permissions - add employee portal permissions if not already present
      const currentData = existingDoc.data();
      const currentPermissions = currentData?.permissions || [];
      const currentDeniedPermissions = currentData?.deniedPermissions || [];

      // Add any missing employee portal permissions
      const newPermissions = [...new Set([...currentPermissions, ...EMPLOYEE_PORTAL_PERMISSIONS])];
      // Remove any denied permissions that we're now granting
      const newDeniedPermissions = currentDeniedPermissions.filter(perm => !EMPLOYEE_PORTAL_PERMISSIONS.includes(perm));

      if (newPermissions.length !== currentPermissions.length || newDeniedPermissions.length !== currentDeniedPermissions.length) {
        await permissionsRef.update({
          permissions: newPermissions,
          deniedPermissions: newDeniedPermissions,
          updatedAt: admin.firestore.Timestamp.now()
        });
        console.log(`🔄 Updated permissions for user ${userId}`);
        return true;
      } else {
        console.log(`⏭️  User ${userId} already has all employee portal permissions`);
        return false;
      }
    } else {
      // Create new permissions document
      await permissionsRef.set({
        userId,
        ownerId,
        role: 'staff', // We'll determine this from user doc if needed
        permissions: EMPLOYEE_PORTAL_PERMISSIONS,
        deniedPermissions: [],
        createdAt: admin.firestore.Timestamp.now(),
        updatedAt: admin.firestore.Timestamp.now()
      });
      console.log(`✅ Created new permissions for user ${userId}`);
      return true;
    }
  } catch (error) {
    console.error(`❌ Error granting permissions to user ${userId}:`, error.message);
    return false;
  }
}

/**
 * Main function to fix all employee portal permissions
 */
async function fixEmployeePortalPermissions() {
  console.log('🚀 Starting Employee Portal Permissions Fix...');
  console.log('📋 This will grant all employee portal permissions to all staff/customers');

  try {
    // Get all staff and customers
    const users = await getAllStaffAndCustomers();

    if (users.length === 0) {
      console.log('ℹ️  No staff or customer users found');
      return;
    }

    let updatedCount = 0;
    let skippedCount = 0;

    // Process each user
    for (const user of users) {
      console.log(`\n👤 Processing user: ${user.email || user.name || user.id}`);

      if (!user.ownerId) {
        console.log(`⚠️  User ${user.id} has no ownerId - skipping`);
        continue;
      }

      const updated = await grantEmployeePortalPermissions(user.id, user.ownerId);
      if (updated) {
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log(`\n🎉 Employee Portal Permissions Fix Complete!`);
    console.log(`📊 Summary:`);
    console.log(`   ✅ Updated: ${updatedCount} users`);
    console.log(`   ⏭️  Skipped: ${skippedCount} users (already had permissions)`);
    console.log(`   👥 Total processed: ${users.length} users`);

    console.log(`\n🔧 Next steps:`);
    console.log(`   1. Ask employees to refresh their browser`);
    console.log(`   2. Employees should now be able to access the Employee Portal`);
    console.log(`   3. Test by logging in as a staff/customer user`);

  } catch (error) {
    console.error('❌ Error during permissions fix:', error);
    process.exit(1);
  }
}

// Alternative: Fix permissions for a specific user
async function fixSingleUserPermissions(userId) {
  console.log(`🔧 Fixing permissions for user: ${userId}`);

  try {
    // Get user document
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      console.log(`❌ User ${userId} not found`);
      return;
    }

    const userData = userDoc.data();
    if (!userData.ownerId) {
      console.log(`❌ User ${userId} has no ownerId`);
      return;
    }

    const updated = await grantEmployeePortalPermissions(userId, userData.ownerId);

    if (updated) {
      console.log(`✅ Successfully granted employee portal permissions to user ${userId}`);
    } else {
      console.log(`ℹ️  User ${userId} already has all employee portal permissions`);
    }

  } catch (error) {
    console.error(`❌ Error fixing permissions for user ${userId}:`, error);
  }
}

// Run the script
if (require.main === module) {
  // Check if a specific user ID was provided
  const userId = process.argv[2];

  if (userId) {
    console.log(`🎯 Fixing permissions for specific user: ${userId}`);
    fixSingleUserPermissions(userId);
  } else {
    console.log('🔧 Fixing permissions for ALL staff and customers');
    console.log('⚠️  This will affect all users in your system');
    console.log('Press Ctrl+C to cancel, or wait 3 seconds to continue...');

    setTimeout(() => {
      fixEmployeePortalPermissions();
    }, 3000);
  }
}

module.exports = {
  fixEmployeePortalPermissions,
  fixSingleUserPermissions,
  EMPLOYEE_PORTAL_PERMISSIONS
};
