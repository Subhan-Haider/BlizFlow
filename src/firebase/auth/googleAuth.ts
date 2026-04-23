import { auth } from "../index";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { FirebaseError } from "firebase/app";

const provider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, provider);
    console.log("User Info:", result.user);
    return result.user;
  } catch (error) {
    console.error("Firebase Google Sign-in Error:", error);

    // Provide helpful error message for unauthorized-domain error
    if (error instanceof FirebaseError && error.code === 'auth/unauthorized-domain') {
      const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'unknown';
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'invoicing-system-1889d';
      const firebaseConsoleUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;

      // Check if it's an IP address
      const isIPAddress = /^\d+\.\d+\.\d+\.\d+$/.test(currentDomain);
      const domainType = isIPAddress ? 'IP address' : 'domain';

      const helpfulError = new Error(
        `🔴 ${domainType.charAt(0).toUpperCase() + domainType.slice(1)} "${currentDomain}" is not authorized in Firebase Console.\n\n` +
        `✅ QUICK FIX (Takes 2 minutes):\n\n` +
        `1. Open this link: ${firebaseConsoleUrl}\n` +
        `2. Scroll down to "Authorized domains" section\n` +
        `3. Click "Add domain" button\n` +
        `4. Enter: "${currentDomain}" (exactly as shown)\n` +
        `5. Click "Add"\n` +
        `6. Also add these ${isIPAddress ? 'domains' : 'IP addresses'} if needed:\n` +
        `   - www.blizflow.online\n` +
        `   - blizflow.online\n` +
        `   - localhost (for local development)\n` +
        (isIPAddress ? `   - 127.0.0.1 (for localhost IP)\n` : '') +
        `\n7. Refresh this page after adding ${domainType}\n\n` +
        `💡 Note: Changes take effect immediately - no waiting needed!\n` +
        (isIPAddress ? `\n⚠️ Tip: For local development, consider using "localhost" instead of IP address for better compatibility.` : '')
      );
      helpfulError.name = error.name;

      // Also log the direct link for easy copy-paste
      console.error('🔗 Direct link to Firebase Console:', firebaseConsoleUrl);
      console.error(`📋 ${domainType.charAt(0).toUpperCase() + domainType.slice(1)} to add:`, `"${currentDomain}"`);
      console.error('\n🔴 Domain "' + currentDomain + '" is not authorized in Firebase Console.');
      console.error('\n✅ QUICK FIX (Takes 2 minutes):');
      console.error('\n1. Open this link: ' + firebaseConsoleUrl);
      console.error('2. Scroll down to "Authorized domains" section');
      console.error('3. Click "Add domain" button');
      console.error('4. Enter: "' + currentDomain + '" (exactly as shown)');
      console.error('5. Click "Add"');
      console.error('6. Also add these domains:');
      console.error('   - www.blizflow.online');
      console.error('   - blizflow.online');
      console.error('   - localhost (for local development)');
      if (isIPAddress) {
        console.error('   - 127.0.0.1 (for localhost IP)');
      }
      console.error('\n7. Refresh this page after adding domains');
      console.error('\n💡 Note: Changes take effect immediately - no waiting needed!');

      throw helpfulError;
    }

    // Handle OAuth client deletion error
    if (error instanceof FirebaseError && error.code === 'auth/unauthorized-domain') {
      // This was already handled above
      throw error;
    }

    // Handle OAuth client deletion
    if (error instanceof FirebaseError && error.message.includes('deleted_client')) {
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'invoicing-system-1889d';
      const googleConsoleUrl = `https://console.cloud.google.com/apis/credentials?project=${projectId}`;

      const helpfulError = new Error(
        `🔴 Google OAuth Client Deleted\n\n` +
        `The Google OAuth client credentials have been deleted from Google Cloud Console.\n\n` +
        `✅ QUICK FIX (Takes 5-10 minutes):\n\n` +
        `1. Open this link: ${googleConsoleUrl}\n` +
        `2. Click "Create Credentials" → "OAuth client ID"\n` +
        `3. Choose application type: "Web application"\n` +
        `4. Add authorized origins:\n` +
        `   - https://blizflow.online\n` +
        `   - https://www.blizflow.online\n` +
        `   - http://localhost:3000 (for local development)\n` +
        `5. Add authorized redirect URIs:\n` +
        `   - https://blizflow.online/sign-in\n` +
        `   - https://www.blizflow.online/sign-in\n` +
        `   - http://localhost:3000/sign-in\n` +
        `6. Copy the Client ID and Client Secret\n` +
        `7. Go to Firebase Console: https://console.firebase.google.com/project/${projectId}/authentication/settings\n` +
        `8. Update the Google sign-in provider with the new credentials\n` +
        `9. Test the sign-in again\n\n` +
        `💡 Note: Make sure the credentials match exactly in both Google Cloud Console and Firebase Console!`
      );
      helpfulError.name = error.name;

      console.error('🔗 Google Cloud Console:', googleConsoleUrl);
      console.error('🔴 OAuth client has been deleted. Follow the steps above to recreate it.');

      throw helpfulError;
    }

    // Handle benign popup closure
    if (error instanceof FirebaseError && (
      error.code === 'auth/popup-closed-by-user' ||
      error.code === 'auth/cancelled-popup-request'
    )) {
      console.log("Sign-in cancelled by user.");
      return null;
    }

    throw error;
  }
};


