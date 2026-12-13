'use client';

import { useState } from 'react';
import { CreditCard, Printer, ScanBarcode, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import posService from '@/services/posService';

export default function RegisterHardware() {
  const [scanInput, setScanInput] = useState('');
  const [scanResult, setScanResult] = useState('');
  const [printStatus, setPrintStatus] = useState('');

  function recordScan(value: string) {
    const code = value.trim();
    if (!code) return;
    setScanResult(code);
    setScanInput('');
  }

  function printTest() {
    const now = new Date();
    const opened = posService.printReceipt({
      userId: '',
      createdBy: '',
      transactionNumber: 'PRINTER-TEST',
      createdAt: now,
      items: [{ name: 'Printer test only', price: 0, quantity: 1, subtotal: 0, timestamp: now }],
      subtotal: 0,
      tax: 0,
      discount: 0,
      total: 0,
      paymentMethod: 'other',
      status: 'completed',
    }, 'BlizFlow · Printer test');

    setPrintStatus(opened
      ? 'Select your receipt printer in the print dialog.'
      : 'Allow pop-ups for BlizFlow, then try again.');
  }

  return (
    <section aria-labelledby="hardware-title" className="space-y-4">
      <h2 id="hardware-title" className="text-lg font-semibold">Register hardware</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
          <h3 className="flex items-center gap-2 font-semibold"><ScanBarcode size={18} aria-hidden="true" /> Barcode scanner</h3>
          <p className="text-sm text-muted-foreground">Use a USB or Bluetooth scanner in keyboard mode with Enter after each scan, or scan using your camera.</p>
          <form className="space-y-2" onSubmit={event => {
            event.preventDefault();
            recordScan(scanInput);
          }}>
            <Label htmlFor="scanner-test">Test barcode input</Label>
            <div className="flex flex-wrap gap-2">
              <Input id="scanner-test" autoComplete="off" className="min-w-32 flex-1" value={scanInput} onChange={event => setScanInput(event.target.value)} />
              <Button type="submit" variant="outline" disabled={!scanInput.trim()}>Test input</Button>
            </div>
          </form>
          <BarcodeScanner onScan={recordScan} buttonText="Test camera" />
          {scanResult && <p role="status" className="break-all text-sm">Received <span className="font-mono">{scanResult}</span></p>}
        </section>
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h3 className="flex items-center gap-2 font-semibold"><Printer size={18} aria-hidden="true" /> Receipt printer</h3>
          <p className="text-sm text-muted-foreground">Install the printer on this device, then select it in the system print dialog. Use a USB or network printer that your device can print to.</p>
          <Button type="button" variant="outline" onClick={printTest}>Print test receipt</Button>
          {printStatus && <p role="status" className="text-sm">{printStatus}</p>}
        </section>
        <section className="space-y-2 rounded-xl border bg-card p-4">
          <h3 className="flex items-center gap-2 font-semibold"><Wallet size={18} aria-hidden="true" /> Cash drawer</h3>
          <p className="text-sm text-muted-foreground">Use a manual drawer or a compatible printer-driven drawer. For automatic opening when a receipt prints, configure the drawer in your printer driver if it supports that option.</p>
        </section>
        <section className="space-y-2 rounded-xl border bg-card p-4">
          <h3 className="flex items-center gap-2 font-semibold"><CreditCard size={18} aria-hidden="true" /> Payment terminal</h3>
          <p className="text-sm text-muted-foreground">Take the card payment on your standalone terminal. After it approves the amount, confirm and record it in BlizFlow.</p>
        </section>
      </div>
    </section>
  );
}
