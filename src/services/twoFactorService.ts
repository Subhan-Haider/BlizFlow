import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { requestTwoFactor } from '@/firebase/auth/two-factor';
import { initiateOtpFlow, verifyOtp } from './otpService';

class TwoFactorService {
  /**
   * Generate a TOTP secret for 2FA
   */
  async generateSecret(userId: string): Promise<{ secret: string; qrCode: string }> {
    try {
      const secret = this.generateRandomSecret();

      // Save secret to Firestore
      await setDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: false,
        secret,
        method: 'app',
        createdAt: serverTimestamp(),
      });

      // Generate QR code URL for authenticator apps
      const email = (await getDoc(doc(db, 'users', userId))).data()?.email || 'user@example.com';
      const qrCode = `otpauth://totp/BlizFlow:${encodeURIComponent(email)}?secret=${secret}&issuer=BlizFlow`;

      return { secret, qrCode };
    } catch (error: any) {
      console.error('Error generating 2FA secret:', error);
      throw new Error('Failed to generate 2FA secret');
    }
  }

  /**
   * Enable 2FA for user
   */
  async enable2FA(_userId: string, code: string): Promise<boolean> {
    return (await requestTwoFactor('enable-app', code)).success === true;
  }

  /**
   * Check if 2FA is enabled for user
   */
  async is2FAEnabled(userId: string): Promise<boolean> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists()) {
        return false;
      }

      return twoFactorDoc.data().enabled === true;
    } catch (error) {
      console.error('Error checking 2FA status:', error);
      return false;
    }
  }

  /**
   * Enable email-based 2FA
   */
  async enableEmail2FA(userId: string, email: string): Promise<{ success: boolean; message: string }> {
    try {
      // Send OTP to email
      const otp = await initiateOtpFlow(email);

      // Save email 2FA settings
      await setDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: false, // Will be enabled after verification
        method: 'email',
        email,
        createdAt: serverTimestamp(),
      }, { merge: true });

      return {
        success: true,
        message: 'Verification code sent to your email. Please verify to enable 2FA.',
      };
    } catch (error: any) {
      console.error('Error enabling email 2FA:', error);
      return {
        success: false,
        message: error.message || 'Failed to enable email 2FA',
      };
    }
  }

  /**
   * Verify and enable email 2FA
   */
  async verifyAndEnableEmail2FA(userId: string, email: string, code: string): Promise<boolean> {
    try {
      // Verify OTP
      const result = await verifyOtp(email, code);

      if (!result.success) {
        return false;
      }

      // Enable 2FA
      await updateDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: true,
        method: 'email',
        email,
        enabledAt: serverTimestamp(),
      });

      return true;
    } catch (error) {
      console.error('Error verifying email 2FA:', error);
      return false;
    }
  }

  /**
   * Send 2FA code via email
   */
  async sendEmail2FACode(userId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists() || twoFactorDoc.data().method !== 'email') {
        return { success: false, message: 'Email 2FA not configured' };
      }

      const userDoc = await getDoc(doc(db, 'users', userId));
      const email = userDoc.data()?.email || twoFactorDoc.data().email;

      if (!email) {
        return { success: false, message: 'Email not found' };
      }

      // Send OTP
      await initiateOtpFlow(email);

      return { success: true, message: '2FA code sent to your email' };
    } catch (error: any) {
      console.error('Error sending email 2FA code:', error);
      return { success: false, message: error.message || 'Failed to send 2FA code' };
    }
  }

  /**
   * Enable phone-based 2FA (SIM)
   */
  async enablePhone2FA() { return { success: false, message: 'Phone 2FA is disabled' }; }



  /**
   * Verify and enable phone 2FA
   */
  async verifyAndEnablePhone2FA() { return false; }



  /**
   * Generate backup codes
   */
  async generateBackupCodes(userId: string): Promise<string[]> {
    try {
      const codes = Array.from({ length: 10 }, () =>
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );

      await updateDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        backupCodes: codes,
        backupCodesGeneratedAt: serverTimestamp(),
      });

      return codes;
    } catch (error: any) {
      console.error('Error generating backup codes:', error);
      throw new Error('Failed to generate backup codes');
    }
  }

  /**
   * Get backup codes
   */
  async getBackupCodes(userId: string): Promise<string[] | null> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists()) {
        return null;
      }

      return twoFactorDoc.data().backupCodes || null;
    } catch (error) {
      console.error('Error getting backup codes:', error);
      return null;
    }
  }

  /**
   * Send 2FA code via phone (SMS)
   */
  async sendPhone2FACode() { return { success: false, message: 'Phone 2FA is disabled' }; }


  private generateRandomSecret(): string {
    // Generate a 32-character base32 secret
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => chars[byte & 31]).join('');
  }

}

// Export a shared instance for app-wide use
const twoFactorService = new TwoFactorService();
export default twoFactorService;
export { TwoFactorService, twoFactorService };

