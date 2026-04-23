import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { toast } from 'sonner';
import { initiateOtpFlow, verifyOtp } from './otpService';

// For TOTP (Time-based One-Time Password) - using a simple implementation
// In production, use a library like 'otplib' or 'speakeasy'
class TwoFactorService {
  /**
   * Generate a TOTP secret for 2FA
   */
  async generateSecret(userId: string): Promise<{ secret: string; qrCode: string }> {
    try {
      // Generate a random secret (in production, use proper TOTP library)
      const secret = this.generateRandomSecret();

      // Save secret to Firestore
      await setDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: false,
        secret,
        createdAt: serverTimestamp(),
      });

      // Generate QR code URL for authenticator apps
      const email = (await getDoc(doc(db, 'users', userId))).data()?.email || 'user@example.com';
      const qrCode = `otpauth://totp/BlizFlow:${email}?secret=${secret}&issuer=BlizFlow`;

      return { secret, qrCode };
    } catch (error: any) {
      console.error('Error generating 2FA secret:', error);
      throw new Error('Failed to generate 2FA secret');
    }
  }

  /**
   * Enable 2FA for user
   */
  async enable2FA(userId: string, code: string): Promise<boolean> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists()) {
        throw new Error('2FA not set up. Please generate a secret first.');
      }

      const { secret } = twoFactorDoc.data();

      // Verify the code (in production, use proper TOTP verification)
      const isValid = this.verifyTOTP(secret, code);

      if (!isValid) {
        return false;
      }

      // Enable 2FA
      await updateDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: true,
        enabledAt: serverTimestamp(),
      });

      return true;
    } catch (error: any) {
      console.error('Error enabling 2FA:', error);
      return false;
    }
  }

  /**
   * Disable 2FA for user
   */
  async disable2FA(userId: string, code: string): Promise<boolean> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists() || !twoFactorDoc.data().enabled) {
        return false;
      }

      const { secret } = twoFactorDoc.data();

      // Verify the code before disabling
      const isValid = this.verifyTOTP(secret, code);

      if (!isValid) {
        return false;
      }

      // Disable 2FA
      await updateDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: false,
        disabledAt: serverTimestamp(),
      });

      return true;
    } catch (error: any) {
      console.error('Error disabling 2FA:', error);
      return false;
    }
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
   * Verify 2FA code during login
   */
  async verify2FACode(userId: string, code: string): Promise<boolean> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists() || !twoFactorDoc.data().enabled) {
        return false;
      }

      const twoFactorData = twoFactorDoc.data();

      // Check if email-based 2FA is enabled
      if (twoFactorData.method === 'email') {
        // Verify email OTP
        const userDoc = await getDoc(doc(db, 'users', userId));
        const email = userDoc.data()?.email;
        if (email) {
          const result = await verifyOtp(email, code);
          return result.success;
        }
        return false;
      }

      // Check if phone-based 2FA is enabled
      if (twoFactorData.method === 'phone') {
        const phone = twoFactorData.phone;
        if (phone) {
          const result = await verifyOtp(phone, code);
          return result.success;
        }
        return false;
      }

      // TOTP-based 2FA (App)
      const { secret } = twoFactorData;
      return this.verifyTOTP(secret, code);
    } catch (error) {
      console.error('Error verifying 2FA code:', error);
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
  async enablePhone2FA(userId: string, phone: string): Promise<{ success: boolean; message: string }> {
    try {
      // Logic for sending SMS would go here (e.g. via Twilio or Firebase linkWithPhoneNumber)
      // Since linkWithPhoneNumber is handled on UI, we just mark the intention
      await setDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: false,
        method: 'phone',
        phone,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      return {
        success: true,
        message: 'Phone 2FA initiated. Please verify the code sent to your phone.',
      };
    } catch (error: any) {
      console.error('Error enabling phone 2FA:', error);
      return { success: false, message: error.message || 'Failed to initiate phone 2FA' };
    }
  }

  /**
   * Verify and enable phone 2FA
   */
  async verifyAndEnablePhone2FA(userId: string, phone: string): Promise<boolean> {
    try {
      // In this system, we rely on the frontend having already verified the phone via linkWithPhoneNumber
      // This call just marks it as officially "Enabled for MFA" in our custom service
      await updateDoc(doc(db, 'users', userId, 'security', 'twoFactor'), {
        enabled: true,
        method: 'phone',
        phone,
        enabledAt: serverTimestamp(),
      });

      return true;
    } catch (error) {
      console.error('Error enabling phone 2FA:', error);
      return false;
    }
  }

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
  async sendPhone2FACode(userId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const twoFactorDoc = await getDoc(doc(db, 'users', userId, 'security', 'twoFactor'));

      if (!twoFactorDoc.exists() || twoFactorDoc.data().method !== 'phone') {
        return { success: false, message: 'Phone 2FA not configured' };
      }

      const phone = twoFactorDoc.data().phone;

      if (!phone) {
        return { success: false, message: 'Phone number not found' };
      }

      // In a real app, you'd use Twilio/AWS SNS here.
      // For now, we'll use our internal OTP service but mock the SMS sending.
      const otp = await initiateOtpFlow(phone);

      console.log(`📱 [MOCK SMS] 2FA code for ${phone}: ${otp}`);

      return { success: true, message: '2FA code sent to your phone' };
    } catch (error: any) {
      console.error('Error sending phone 2FA code:', error);
      return { success: false, message: error.message || 'Failed to send 2FA code' };
    }
  }
  private generateRandomSecret(): string {
    // Generate a 32-character base32 secret
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  }

  private verifyTOTP(secret: string, code: string): boolean {
    // Simple verification (in production, use proper TOTP library)
    // For now, accept any 6-digit code for testing
    // TODO: Implement proper TOTP verification using a library like 'otplib'
    return /^\d{6}$/.test(code);
  }
}

// Export a shared instance for app-wide use
const twoFactorService = new TwoFactorService();
export default twoFactorService;
export { TwoFactorService, twoFactorService };

