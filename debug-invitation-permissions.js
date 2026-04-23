// Debug script to check invitation creation permissions
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK (you'll need to set up credentials)
if (!admin.apps.length) {
  // This will fail without proper credentials, but shows the structure
  console.log('Firebase Admin SDK not initialized - run with proper credentials');
}

async function debugInvitationPermissions() {
  console.log('🔍 Debugging Invitation Creation Permissions');
  console.log('==============================================');

  // This would need to be run in an environment with proper Firebase credentials
  console.log('To debug this issue:');
  console.log('1. Set up Firebase Admin SDK credentials');
  console.log('2. Run this script in your environment');
  console.log('3. Check what role the user has in Firestore');
  console.log('4. Verify that request.auth is properly set');

  console.log('\nPossible causes of PERMISSION_DENIED:');
  console.log('1. User is not authenticated in Firestore context');
  console.log('2. User document does not exist in /users/ collection');
  console.log('3. User role is not set to "owner", "admin", or "super_admin"');
  console.log('4. The isAdmin() or isSuperAdmin() helper functions are failing');
  console.log('5. Request.auth.uid does not match the user trying to create invitation');

  console.log('\nFirestore Rules for invitation creation:');
  console.log('- User must be authenticated (request.auth != null)');
  console.log('- User must be owner (request.resource.data.ownerId == request.auth.uid)');
  console.log('- OR user must be admin (isAdmin() function returns true)');
  console.log('- OR user must be super admin (isSuperAdmin() function returns true)');

  console.log('\nTo fix this:');
  console.log('1. Check user role in Firestore /users/{userId} document');
  console.log('2. Ensure user is properly authenticated');
  console.log('3. Verify Firestore rules are deployed');
  console.log('4. Check Firebase Console for any rule deployment issues');
}

debugInvitationPermissions();
