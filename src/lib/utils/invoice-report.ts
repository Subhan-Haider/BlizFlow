import type { Row } from 'write-excel-file/browser';

type Invoice = {
  invoiceNumber?: string;
  invoice_number?: string;
  clientName?: string;
  client_name?: string;
  issueDate?: string;
  issue_date?: string;
  dueDate?: string;
  due_date?: string;
  status?: string;
  currency?: string;
  total?: number;
};

const headings = ['Invoice', 'Client', 'Issued', 'Due', 'Status', 'Currency', 'Total'];

export function invoiceRows(invoices: Invoice[]) {
  return invoices.map(i => [
    i.invoiceNumber || i.invoice_number || '',
    i.clientName || i.client_name || '',
    i.issueDate || i.issue_date || '',
    i.dueDate || i.due_date || '',
    i.status || 'sent',
    i.currency || '',
    i.total ?? 0,
  ] as const);
}

export async function createReport(invoices: Invoice[], filter: string, format: 'pdf' | 'xlsx') {
  const rows = invoiceRows(invoices);
  if (format === 'xlsx') {
    const { default: writeExcel } = await import('write-excel-file/browser');
    const data: Row[] = [
      headings.map(value => ({ value, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#065F46' })),
      ...rows.map(row => row.map(value => typeof value === 'number'
        ? { type: Number, value, format: '#,##0.00' }
        : { type: String, value })),
    ];
    return writeExcel(data, {
      sheet: 'Invoices',
      columns: [22, 34, 16, 16, 16, 14, 18].map(width => ({ width })),
    }).toBlob();
  }

  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const pdf = new jsPDF({ orientation: 'landscape' });
  pdf.setFontSize(18).text('Invoices', 14, 17);
  pdf.setFontSize(10).text(`Filter: ${filter}    |    Records: ${rows.length}`, 14, 24);
  autoTable(pdf, {
    startY: 30,
    head: [headings],
    body: rows.map(row => row.map(value => typeof value === 'number' ? value.toFixed(2) : value)),
    headStyles: { fillColor: [6, 95, 70] },
    columnStyles: { 6: { halign: 'right' } },
    didDrawPage: ({ pageNumber }) => {
      pdf.setFontSize(9).text(`Page ${pageNumber}`, 282, 203, { align: 'right' });
    },
  });
  return pdf.output('blob');
}
