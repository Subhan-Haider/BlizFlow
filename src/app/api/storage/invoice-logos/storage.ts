import { join } from 'node:path';

export const MAX_INVOICE_LOGO_BYTES = 10 * 1024 * 1024;

export function invoiceLogoDirectory() {
  return join(process.env.BIZFLOW_STORAGE_DIR || join(process.cwd(), '.bizflow-storage'), 'invoice-logos');
}
