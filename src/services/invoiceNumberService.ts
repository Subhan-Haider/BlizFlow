import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/firebase';

export interface InvoiceNumberConfig {
  prefix?: string; // e.g., "INV", "BIZ"
  format?: 'sequential' | 'date-sequential' | 'random'; // Number format
  startNumber?: number; // Starting number (default: 1)
  padding?: number; // Zero padding (e.g., 5 = "00001")
  includeYear?: boolean; // Include year in format
  includeMonth?: boolean; // Include month in format
}

const DEFAULT_CONFIG: InvoiceNumberConfig = {
  prefix: 'INV',
  format: 'date-sequential',
  startNumber: 1,
  padding: 5,
  includeYear: true,
  includeMonth: true,
};

/**
 * Generate invoice number based on user's configuration or default format
 */
export async function generateInvoiceNumber(
  userId: string,
  config?: InvoiceNumberConfig
): Promise<string> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  
  try {
    // Get user's invoice number settings from Firestore
    const settingsRef = collection(db, `users/${userId}/settings`);
    const settingsQuery = query(settingsRef, where('type', '==', 'invoiceNumber'));
    const settingsSnapshot = await getDocs(settingsQuery);
    
    let userConfig = finalConfig;
    if (!settingsSnapshot.empty) {
      const settingsData = settingsSnapshot.docs[0].data();
      userConfig = { ...finalConfig, ...settingsData.config };
    }
    
    // Generate based on format
    switch (userConfig.format) {
      case 'date-sequential':
        return await generateDateSequentialNumber(userId, userConfig);
      case 'sequential':
        return await generateSequentialNumber(userId, userConfig);
      case 'random':
        return generateRandomNumber(userConfig);
      default:
        return await generateDateSequentialNumber(userId, userConfig);
    }
  } catch (error) {
    console.error('Error generating invoice number:', error);
    // Fallback to simple format
    return generateFallbackNumber(finalConfig);
  }
}

/**
 * Generate date-sequential invoice number (e.g., INV-2024-01-00001)
 */
async function generateDateSequentialNumber(
  userId: string,
  config: InvoiceNumberConfig
): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  
  // Get the last invoice number for this month
  const invoicesRef = collection(db, `users/${userId}/invoices`);
  const monthStart = new Date(year, now.getMonth(), 1);
  const monthEnd = new Date(year, now.getMonth() + 1, 0, 23, 59, 59);
  
  const invoicesQuery = query(
    invoicesRef,
    where('createdAt', '>=', monthStart.toISOString()),
    where('createdAt', '<=', monthEnd.toISOString()),
    orderBy('createdAt', 'desc'),
    limit(1)
  );
  
  const snapshot = await getDocs(invoicesQuery);
  
  let nextNumber = config.startNumber || 1;
  
  if (!snapshot.empty) {
    // Extract number from last invoice
    const lastInvoice = snapshot.docs[0].data();
    const lastNumber = lastInvoice.invoiceNumber;
    
    if (lastNumber) {
      // Try to extract sequential number from last invoice number
      const numberMatch = lastNumber.match(/(\d+)$/);
      if (numberMatch) {
        nextNumber = parseInt(numberMatch[1], 10) + 1;
      }
    }
  }
  
  // Build invoice number
  const parts: string[] = [];
  
  if (config.prefix) {
    parts.push(config.prefix);
  }
  
  if (config.includeYear) {
    parts.push(String(year));
  }
  
  if (config.includeMonth) {
    parts.push(month);
  }
  
  const paddedNumber = String(nextNumber).padStart(config.padding || 5, '0');
  parts.push(paddedNumber);
  
  return parts.join('-');
}

/**
 * Generate simple sequential invoice number (e.g., INV-00001)
 */
async function generateSequentialNumber(
  userId: string,
  config: InvoiceNumberConfig
): Promise<string> {
  // Get the last invoice number
  const invoicesRef = collection(db, `users/${userId}/invoices`);
  const invoicesQuery = query(
    invoicesRef,
    orderBy('createdAt', 'desc'),
    limit(1)
  );
  
  const snapshot = await getDocs(invoicesQuery);
  
  let nextNumber = config.startNumber || 1;
  
  if (!snapshot.empty) {
    const lastInvoice = snapshot.docs[0].data();
    const lastNumber = lastInvoice.invoiceNumber;
    
    if (lastNumber) {
      // Try to extract sequential number
      const numberMatch = lastNumber.match(/(\d+)$/);
      if (numberMatch) {
        nextNumber = parseInt(numberMatch[1], 10) + 1;
      }
    }
  }
  
  const parts: string[] = [];
  if (config.prefix) {
    parts.push(config.prefix);
  }
  
  const paddedNumber = String(nextNumber).padStart(config.padding || 5, '0');
  parts.push(paddedNumber);
  
  return parts.join('-');
}

/**
 * Generate random invoice number
 */
function generateRandomNumber(config: InvoiceNumberConfig): string {
  const random = Math.floor(Math.random() * 1000000);
  const parts: string[] = [];
  
  if (config.prefix) {
    parts.push(config.prefix);
  }
  
  const paddedNumber = String(random).padStart(config.padding || 6, '0');
  parts.push(paddedNumber);
  
  return parts.join('-');
}

/**
 * Fallback number generation
 */
function generateFallbackNumber(config: InvoiceNumberConfig): string {
  const timestamp = Date.now();
  const parts: string[] = [];
  
  if (config.prefix) {
    parts.push(config.prefix);
  }
  
  parts.push(String(timestamp).slice(-8)); // Last 8 digits of timestamp
  
  return parts.join('-');
}

/**
 * Save invoice number configuration for user
 */
export async function saveInvoiceNumberConfig(
  userId: string,
  config: InvoiceNumberConfig
): Promise<void> {
  try {
    const { doc, setDoc } = await import('firebase/firestore');
    await setDoc(
      doc(db, `users/${userId}/settings`, 'invoiceNumber'),
      {
        type: 'invoiceNumber',
        config,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error('Error saving invoice number config:', error);
    throw error;
  }
}

/**
 * Get invoice number configuration for user
 */
export async function getInvoiceNumberConfig(
  userId: string
): Promise<InvoiceNumberConfig | null> {
  try {
    const { doc, getDoc } = await import('firebase/firestore');
    const configDoc = await getDoc(
      doc(db, `users/${userId}/settings`, 'invoiceNumber')
    );
    
    if (configDoc.exists()) {
      return configDoc.data().config as InvoiceNumberConfig;
    }
    
    return null;
  } catch (error) {
    console.error('Error getting invoice number config:', error);
    return null;
  }
}

