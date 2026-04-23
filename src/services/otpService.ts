import { doc, setDoc, getDoc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebase';

/**
 * Generate a 6-digit OTP code
 */
function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Store OTP in Firestore
 */
async function storeOtp(
  email: string,
  otp: string,
  expirationMinutes: number = 10
): Promise<void> {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);

  await setDoc(doc(db, 'otpCodes', email), {
    otp,
    email,
    expiresAt,
    attempts: 0,
    createdAt: serverTimestamp(),
  });
}

/**
 * Verify OTP code
 */
async function verifyOtp(
  email: string,
  enteredOtp: string
): Promise<{ success: boolean; message: string }> {
  try {
    const otpDoc = await getDoc(doc(db, 'otpCodes', email));

    if (!otpDoc.exists()) {
      return { success: false, message: 'OTP not found or expired. Please request a new one.' };
    }

    const otpData = otpDoc.data();
    if (!otpData) {
      return { success: false, message: 'Invalid OTP data.' };
    }

    // Check expiration
    const expiresAt = otpData.expiresAt?.toDate();
    if (expiresAt && expiresAt < new Date()) {
      await deleteDoc(doc(db, 'otpCodes', email));
      return { success: false, message: 'OTP has expired. Please request a new one.' };
    }

    // Check attempts (limit to 5 attempts)
    const attempts = otpData.attempts || 0;
    if (attempts >= 5) {
      await deleteDoc(doc(db, 'otpCodes', email));
      return {
        success: false,
        message: 'Too many failed attempts. Please request a new OTP.',
      };
    }

    // Verify OTP
    if (otpData.otp !== enteredOtp) {
      // Increment attempts
      await updateDoc(doc(db, 'otpCodes', email), {
        attempts: attempts + 1,
      });
      return { success: false, message: 'Invalid OTP code. Please try again.' };
    }

    // OTP verified successfully - delete it
    await deleteDoc(doc(db, 'otpCodes', email));

    return { success: true, message: 'OTP verified successfully!' };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to verify OTP.' };
  }
}

/**
 * Send OTP via email (using API route)
 */
async function sendOtpEmail(email: string, otp: string): Promise<any> {
  try {
    const response = await fetch('/api/send-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, otp }),
    });

    const data = await response.json();

    // Always return the response, even if it failed
    // This allows the UI to show the OTP if SMTP is not configured
    return data;
  } catch (error: any) {
    console.error('Error sending OTP email:', error);
    // Return error but don't throw - OTP is still stored in Firestore
    return { 
      success: false, 
      error: error.message || 'Failed to send OTP email',
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    };
  }
}

/**
 * Complete OTP flow: generate, store, and send
 */
async function initiateOtpFlow(email: string): Promise<string> {
  // Generate OTP
  const otp = generateOtp();

  // Store in Firestore
  await storeOtp(email, otp, 10); // 10 minutes expiration

  // Send via email
  const response = await sendOtpEmail(email, otp);
  
  // Log OTP in development mode or if SMTP not configured
  if (!response.success) {
    console.log(`🔑 OTP for ${email}: ${otp}`);
    if (response.error?.includes('SMTP_NOT_CONFIGURED') || response.error?.includes('NODEMAILER_NOT_INSTALLED')) {
      console.warn('SMTP not configured. OTP logged above. Configure SMTP in .env.local to send emails.');
    }
  }

  return otp; // Return for development/testing
}

/**
 * Delete OTP (cleanup)
 */
async function deleteOtp(email: string): Promise<void> {
  await deleteDoc(doc(db, 'otpCodes', email));
}

export {
  generateOtp,
  storeOtp,
  verifyOtp,
  sendOtpEmail,
  initiateOtpFlow,
  deleteOtp,
};

