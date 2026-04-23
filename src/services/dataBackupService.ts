/**
 * Data Backup Service
 * Automatically backs up all user data to Google Drive
 */

import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebase';
import googleDriveService from './googleDriveService';

export interface BackupData {
  timestamp: string;
  version: string;
  userId: string;
  invoices?: any[];
  clients?: any[];
  products?: any[];
  inventory?: any[];
  expenses?: any[];
  projects?: any[];
  crmContacts?: any[];
  crmDeals?: any[];
  budgets?: any[];
  salesForecasts?: any[];
  subscriptions?: any[];
  settings?: any;
  files?: any[];
}

class DataBackupService {
  /**
   * Create comprehensive backup of all user data
   */
  async createFullBackup(userId: string): Promise<BackupData> {
    const backupData: BackupData = {
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      userId,
    };

    try {
      // Backup Invoices
      try {
        const invoicesRef = collection(db, 'users', userId, 'invoices');
        const invoicesSnapshot = await getDocs(invoicesRef);
        backupData.invoices = invoicesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up invoices:', error);
      }

      // Backup Clients
      try {
        const clientsRef = collection(db, 'users', userId, 'clients');
        const clientsSnapshot = await getDocs(clientsRef);
        backupData.clients = clientsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up clients:', error);
      }

      // Backup Products
      try {
        const productsRef = collection(db, 'users', userId, 'products');
        const productsSnapshot = await getDocs(productsRef);
        backupData.products = productsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up products:', error);
      }

      // Backup Inventory
      try {
        const inventoryRef = collection(db, 'users', userId, 'inventory');
        const inventorySnapshot = await getDocs(inventoryRef);
        backupData.inventory = inventorySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up inventory:', error);
      }

      // Backup Expenses
      try {
        const expensesRef = collection(db, 'users', userId, 'expenses');
        const expensesSnapshot = await getDocs(expensesRef);
        backupData.expenses = expensesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up expenses:', error);
      }

      // Backup Projects
      try {
        const projectsRef = collection(db, 'users', userId, 'projects');
        const projectsSnapshot = await getDocs(projectsRef);
        backupData.projects = projectsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up projects:', error);
      }

      // Backup CRM Contacts
      try {
        const contactsRef = collection(db, 'users', userId, 'crmContacts');
        const contactsSnapshot = await getDocs(contactsRef);
        backupData.crmContacts = contactsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up CRM contacts:', error);
      }

      // Backup CRM Deals
      try {
        const dealsRef = collection(db, 'users', userId, 'crmDeals');
        const dealsSnapshot = await getDocs(dealsRef);
        backupData.crmDeals = dealsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up CRM deals:', error);
      }

      // Backup Budgets
      try {
        const budgetsRef = collection(db, 'users', userId, 'budgets');
        const budgetsSnapshot = await getDocs(budgetsRef);
        backupData.budgets = budgetsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up budgets:', error);
      }

      // Backup Sales Forecasts
      try {
        const forecastsRef = collection(db, 'users', userId, 'salesForecasts');
        const forecastsSnapshot = await getDocs(forecastsRef);
        backupData.salesForecasts = forecastsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up sales forecasts:', error);
      }

      // Backup Subscriptions
      try {
        const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
        const subscriptionsSnapshot = await getDocs(subscriptionsRef);
        backupData.subscriptions = subscriptionsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up subscriptions:', error);
      }

      // Backup Settings
      try {
        const settingsRef = collection(db, 'users', userId, 'settings');
        const settingsSnapshot = await getDocs(settingsRef);
        backupData.settings = settingsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up settings:', error);
      }

      // Backup Files
      try {
        const filesRef = collection(db, 'users', userId, 'files');
        const filesSnapshot = await getDocs(filesRef);
        backupData.files = filesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
      } catch (error) {
        console.warn('Error backing up files:', error);
      }

      return backupData;
    } catch (error) {
      console.error('Error creating full backup:', error);
      throw error;
    }
  }

  /**
   * Backup data to Google Drive
   */
  async backupToGoogleDrive(userId: string, data: any, fileName?: string): Promise<string | null> {
    try {
      const isConnected = await googleDriveService.isConnected();
      if (!isConnected) {
        console.warn('Google Drive not connected, skipping backup');
        return null;
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const finalFileName = fileName || `BlizFlow-Backup-${timestamp}.json`;
      const folderPath = 'BlizFlow/Backups';

      // Create backup file in Google Drive
      const fileId = await googleDriveService.createBackup(data, finalFileName);

      if (fileId) {
        console.log('✅ Data backed up to Google Drive:', fileId);
        return fileId;
      }

      return null;
    } catch (error) {
      console.error('Error backing up to Google Drive:', error);
      return null;
    }
  }

  /**
   * Auto-backup: Automatically backup data when changes occur
   */
  async autoBackup(userId: string, dataType: string, data: any): Promise<void> {
    try {
      const isConnected = await googleDriveService.isConnected();
      if (!isConnected) {
        return; // Silently skip if not connected
      }

      // Create incremental backup for specific data type
      const backupData = {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        userId,
        dataType,
        data,
      };

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `BlizFlow-${dataType}-${timestamp}.json`;
      const folderPath = `BlizFlow/Backups/${dataType}`;

      await googleDriveService.uploadFile(
        new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' }),
        fileName,
        folderPath,
        'application/json'
      );

      console.log(`✅ Auto-backed up ${dataType} to Google Drive`);
    } catch (error) {
      console.warn(`⚠️ Auto-backup failed for ${dataType}:`, error);
      // Don't throw - auto-backup failures shouldn't block operations
    }
  }
}

export default new DataBackupService();

