/**
 * BlizFlow Extension Integration
 * Provides communication between web app and Chrome extension
 */

declare global {
  interface Window {
    BlizFlowExtension?: {
      isInstalled: boolean;
      version: string;
      connect: () => Promise<any>;
      sendNotification: (title: string, message: string, type?: string, data?: any) => Promise<void>;
      updateStats: (stats: any) => Promise<void>;
      updateActivity: (activity: any[]) => Promise<void>;
      quickInvoice: (data: any) => Promise<any>;
      quickClient: (data: any) => Promise<any>;
      trackPerformance: (metric: string, value: number) => void;
    };
  }
}

/**
 * Check if extension is installed
 */
export function isExtensionInstalled(): boolean {
  return typeof window !== 'undefined' && !!window.BlizFlowExtension?.isInstalled;
}

/**
 * Connect to extension
 */
export async function connectExtension(): Promise<boolean> {
  if (!isExtensionInstalled()) {
    return false;
  }

  try {
    await window.BlizFlowExtension!.connect();
    return true;
  } catch (error) {
    console.error('Failed to connect to extension:', error);
    return false;
  }
}

/**
 * Send notification to extension
 */
export async function sendExtensionNotification(
  title: string,
  message: string,
  type: string = 'basic',
  data: any = {}
): Promise<void> {
  if (!isExtensionInstalled()) return;

  try {
    await window.BlizFlowExtension!.sendNotification(title, message, type, data);
  } catch (error) {
    console.error('Failed to send notification to extension:', error);
  }
}

/**
 * Update extension stats
 */
export async function updateExtensionStats(stats: {
  invoices: number;
  clients: number;
  revenue: number;
  pending: number;
}): Promise<void> {
  if (!isExtensionInstalled()) return;

  try {
    await window.BlizFlowExtension!.updateStats(stats);
  } catch (error) {
    console.error('Failed to update extension stats:', error);
  }
}

/**
 * Update extension activity
 */
export async function updateExtensionActivity(activity: Array<{
  type: string;
  title: string;
  timestamp: number;
}>): Promise<void> {
  if (!isExtensionInstalled()) return;

  try {
    await window.BlizFlowExtension!.updateActivity(activity);
  } catch (error) {
    console.error('Failed to update extension activity:', error);
  }
}

/**
 * Track performance metric
 */
export function trackExtensionPerformance(metric: string, value: number): void {
  if (!isExtensionInstalled()) return;

  try {
    window.BlizFlowExtension!.trackPerformance(metric, value);
  } catch (error) {
    console.error('Failed to track performance:', error);
  }
}

