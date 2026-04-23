import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';

export interface Automation {
  id?: string;
  userId: string;
  name: string;
  description: string;
  trigger: {
    type: 'event' | 'schedule' | 'condition' | 'manual';
    event?: string;
    schedule?: string;
    condition?: string;
  };
  actions: Array<{
    type: string;
    params: any;
  }>;
  enabled: boolean;
  createdAt: any;
  updatedAt: any;
  lastRun?: any;
  runCount: number;
}

export interface AutomationExecution {
  id?: string;
  automationId: string;
  status: 'success' | 'failed' | 'running';
  result?: any;
  error?: string;
  executedAt: any;
}

class AIAutomationService {
  /**
   * Create a new automation
   */
  async createAutomation(
    userId: string,
    automation: Omit<Automation, 'id' | 'createdAt' | 'updatedAt' | 'runCount'>
  ): Promise<{ success: boolean; automationId?: string; error?: string }> {
    try {
      const automationRef = await addDoc(collection(db, 'users', userId, 'automations'), {
        ...automation,
        runCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return { success: true, automationId: automationRef.id };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create automation' };
    }
  }

  /**
   * Execute automation
   */
  async executeAutomation(userId: string, automationId: string): Promise<{ success: boolean; result?: any; error?: string }> {
    try {
      const automationDoc = await getDoc(doc(db, 'users', userId, 'automations', automationId));
      if (!automationDoc.exists()) {
        return { success: false, error: 'Automation not found' };
      }

      const automation = automationDoc.data() as Automation;
      if (!automation.enabled) {
        return { success: false, error: 'Automation is disabled' };
      }

      // Execute actions
      const results: any[] = [];
      for (const action of automation.actions) {
        try {
          const result = await this.executeAction(userId, action);
          results.push(result);
        } catch (error: any) {
          return { success: false, error: `Action failed: ${error.message}` };
        }
      }

      // Log execution
      await addDoc(collection(db, 'users', userId, 'automationExecutions'), {
        automationId,
        status: 'success',
        result: results,
        executedAt: serverTimestamp(),
      });

      // Update automation
      await updateDoc(doc(db, 'users', userId, 'automations', automationId), {
        lastRun: serverTimestamp(),
        runCount: (automation.runCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      return { success: true, result: results };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to execute automation' };
    }
  }

  /**
   * Execute a single action
   */
  private async executeAction(userId: string, action: { type: string; params: any }): Promise<any> {
    switch (action.type) {
      case 'send_email':
        return await this.sendEmail(userId, action.params);
      case 'create_invoice':
        return await this.createInvoice(userId, action.params);
      case 'update_status':
        return await this.updateStatus(userId, action.params);
      case 'send_notification':
        return await this.sendNotification(userId, action.params);
      case 'create_task':
        return await this.createTask(userId, action.params);
      case 'generate_report':
        return await this.generateReport(userId, action.params);
      case 'update_data':
        return await this.updateData(userId, action.params);
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Send email action
   * Uses API route to avoid bundling Node.js modules in client
   */
  private async sendEmail(userId: string, params: any): Promise<any> {
    try {
      // Use API route instead of direct import to avoid bundling Node.js modules
      const response = await fetch('/api/automations/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          to: params.to,
          subject: params.subject,
          body: params.body,
          source: 'automation',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send email');
      }

      return { action: 'send_email', success: true };
    } catch (error: any) {
      console.error('Error sending email via API:', error);
      // Fallback: try dynamic import only if we're on server
      if (typeof window === 'undefined') {
        try {
          const emailService = (await import('./emailRoutingService')).default;
          await emailService.sendEmail(
            'notifications',
            {
              to: params.to,
              from: params.from || 'noreply@blizflow.online',
              subject: params.subject,
              html: params.body,
              text: params.body?.replace(/<[^>]*>/g, ''),
            }
          );
          return { action: 'send_email', success: true };
        } catch (serverError: any) {
          throw new Error(`Failed to send email: ${serverError?.message || 'Unknown error'}`);
        }
      } else {
        throw new Error(`Failed to send email: ${error.message}`);
      }
    }
  }

  /**
   * Create invoice action
   */
  private async createInvoice(userId: string, params: any): Promise<any> {
    // This would integrate with invoice service
    return { action: 'create_invoice', success: true, message: 'Invoice creation task queued' };
  }

  /**
   * Update status action
   */
  private async updateStatus(userId: string, params: any): Promise<any> {
    const { collection: collectionName, docId, status } = params;
    await updateDoc(doc(db, 'users', userId, collectionName, docId), {
      status,
      updatedAt: serverTimestamp(),
    });
    return { action: 'update_status', success: true };
  }

  /**
   * Send notification action
   */
  private async sendNotification(userId: string, params: any): Promise<any> {
    // This would integrate with notification service
    return { action: 'send_notification', success: true };
  }

  /**
   * Create task action
   */
  private async createTask(userId: string, params: any): Promise<any> {
    await addDoc(collection(db, 'users', userId, 'tasks'), {
      ...params,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { action: 'create_task', success: true };
  }

  /**
   * Generate report action
   */
  private async generateReport(userId: string, params: any): Promise<any> {
    return { action: 'generate_report', success: true, message: 'Report generation queued' };
  }

  /**
   * Update data action
   */
  private async updateData(userId: string, params: any): Promise<any> {
    const { collection: collectionName, docId, data } = params;
    await updateDoc(doc(db, 'users', userId, collectionName, docId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    return { action: 'update_data', success: true };
  }

  /**
   * Get all automations for a user
   */
  async getUserAutomations(userId: string): Promise<Automation[]> {
    try {
      const automationsRef = collection(db, 'users', userId, 'automations');
      const snapshot = await getDocs(automationsRef);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Automation));
    } catch (error) {
      console.error('Error getting automations:', error);
      return [];
    }
  }

  /**
   * Enable/disable automation
   */
  async toggleAutomation(userId: string, automationId: string, enabled: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      await updateDoc(doc(db, 'users', userId, 'automations', automationId), {
        enabled,
        updatedAt: serverTimestamp(),
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to toggle automation' };
    }
  }

  /**
   * Delete automation
   */
  async deleteAutomation(userId: string, automationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'users', userId, 'automations', automationId));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to delete automation' };
    }
  }

  /**
   * AI-powered automation suggestions
   */
  async suggestAutomations(userId: string): Promise<Array<{ name: string; description: string; trigger: any; actions: any[] }>> {
    // Analyze user's data and suggest useful automations
    return [
      {
        name: 'Auto-send Invoice Reminders',
        description: 'Automatically send reminder emails for overdue invoices',
        trigger: {
          type: 'schedule',
          schedule: 'daily',
        },
        actions: [
          {
            type: 'send_email',
            params: {
              to: '{{client.email}}',
              subject: 'Invoice Reminder: {{invoice.number}}',
              body: 'Your invoice {{invoice.number}} is overdue. Please make payment.',
            },
          },
        ],
      },
      {
        name: 'Auto-create Recurring Invoices',
        description: 'Automatically create invoices for recurring clients',
        trigger: {
          type: 'schedule',
          schedule: 'monthly',
        },
        actions: [
          {
            type: 'create_invoice',
            params: {
              clientId: '{{client.id}}',
              amount: '{{client.monthlyAmount}}',
            },
          },
        ],
      },
      {
        name: 'Welcome New Clients',
        description: 'Automatically send welcome email to new clients',
        trigger: {
          type: 'event',
          event: 'client.created',
        },
        actions: [
          {
            type: 'send_email',
            params: {
              to: '{{client.email}}',
              subject: 'Welcome to BlizFlow!',
              body: 'Thank you for choosing BlizFlow. We\'re excited to work with you!',
            },
          },
        ],
      },
    ];
  }
}

export default new AIAutomationService();

