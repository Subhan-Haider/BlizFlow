'use client';

import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '@/firebase';
import { defaultDesign, designStyles, InvoiceDesign } from '@/lib/invoice-design';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Props {
  design: InvoiceDesign;
  onChange: (value: InvoiceDesign) => void;
  ownerId?: string | null;
  companyName: string;
  logoUrl: string | null;
}

export function InvoiceDesigner({ design, onChange, ownerId, companyName, logoUrl }: Props) {
  const [saving, setSaving] = useState(false);
  const { tint, ink, fontFamily } = designStyles(design);
  const change = (patch: Partial<InvoiceDesign>) => onChange({ ...design, ...patch });

  async function saveDefault() {
    if (!ownerId) return;
    setSaving(true);
    try {
      const { showBranding, ...invoiceDesign } = design;
      await setDoc(doc(db, 'users', ownerId, 'settings', 'invoice'), { invoiceDesign, showBranding }, { merge: true });
      toast.success('Design saved for new invoices');
    } catch {
      toast.error('Could not save the company default. You can still use this design on this invoice.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="rounded-xl border text-sm">
      <summary className="cursor-pointer p-4 font-semibold">
        Invoice designer
        <span className="ml-3 inline-block size-3 rounded-full border" style={{ background: design.accent }} />
        <span className="ml-2 font-normal text-muted-foreground">Color, font &amp; footer</span>
      </summary>
      <div className="grid gap-5 border-t p-4 md:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <fieldset>
            <legend className="mb-2 font-medium">Brand color</legend>
            <div className="flex flex-wrap items-center gap-2">
              {['#047857', '#1d4ed8', '#7c3aed', '#be123c', '#c2410c', '#172033'].map(accent => (
                <button key={accent} type="button" aria-label={'Use ' + accent} aria-pressed={design.accent === accent}
                  className="size-7 rounded-full border aria-pressed:ring-2 aria-pressed:ring-foreground aria-pressed:ring-offset-2"
                  style={{ background: accent }} onClick={() => change({ accent })} />
              ))}
              <input type="color" aria-label="Custom brand color" className="h-8 w-10 cursor-pointer bg-transparent"
                value={design.accent} onChange={e => change({ accent: e.target.value })} />
              <code className="text-xs">{design.accent}</code>
            </div>
          </fieldset>
          <label className="block font-medium">Typeface
            <select className="mt-1 block h-10 w-full rounded-md border bg-background px-3" value={design.font}
              onChange={e => change({ font: e.target.value as InvoiceDesign['font'] })}>
              <option value="sans">Sans serif</option>
              <option value="serif">Serif</option>
              <option value="mono">Monospace</option>
            </select>
          </label>
          <label className="block font-medium">Footer message
            <Input className="mt-1" maxLength={120} value={design.footer} placeholder="Leave blank to hide"
              onChange={e => change({ footer: e.target.value })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={design.showBranding} onChange={e => change({ showBranding: e.target.checked })} />
            Show BizFlow credit
          </label>
          <div className="flex flex-wrap gap-2">
            {ownerId && <Button type="button" variant="outline" disabled={saving} onClick={saveDefault}>
              {saving ? 'Saving...' : 'Save design as default'}
            </Button>}
            <Button type="button" variant="ghost" onClick={() => onChange(defaultDesign)}>Reset design</Button>
          </div>
        </div>
        <div className="min-w-0 rounded-lg bg-muted p-4">
          <p className="mb-3 text-xs font-medium text-muted-foreground">Sample invoice</p>
          <div className="break-words border-t-4 bg-white p-4 text-xs text-slate-800 shadow-sm"
            style={{ fontFamily, borderColor: design.accent }}>
            <div className="mb-6 flex items-start justify-between gap-3 text-base font-bold">
              {logoUrl ? <img src={logoUrl} alt="Company logo" className="max-h-10 max-w-[45%] object-contain" /> :
                <span className="min-w-0">{companyName || 'Your company'}</span>}
              <span>INVOICE</span>
            </div>
            <div className="flex justify-between p-2 font-bold" style={{ background: tint, color: ink }}>
              <span>Description</span><span>Amount</span>
            </div>
            <div className="flex justify-between p-2"><span>Services</span><span>$250.00</span></div>
            <div className="ml-auto mt-4 w-fit p-2 font-bold" style={{ background: tint, color: ink }}>Total &nbsp; $250.00</div>
            <div className="mt-6 border-t pt-3 text-[11px] text-slate-600">
              <p>{design.footer}</p>
              {design.showBranding && <p>Generated by BizFlow</p>}
            </div>
          </div>
        </div>
      </div>
    </details>
  );
}
