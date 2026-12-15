export interface InvoiceDesign {
  accent: string;
  font: 'sans' | 'serif' | 'mono';
  footer: string;
  showBranding: boolean;
}

export const defaultDesign: InvoiceDesign = {
  accent: '#047857',
  font: 'sans',
  footer: 'Thank you for your business!',
  showBranding: true,
};

export function readDesign(value?: Partial<InvoiceDesign> | null, branding = true): InvoiceDesign {
  return {
    accent: typeof value?.accent === 'string' && /^#[0-9a-f]{6}$/i.test(value.accent)
      ? value.accent : defaultDesign.accent,
    font: value?.font === 'serif' || value?.font === 'mono' ? value.font : 'sans',
    footer: typeof value?.footer === 'string' ? value.footer.slice(0, 120) : defaultDesign.footer,
    showBranding: typeof value?.showBranding === 'boolean' ? value.showBranding : branding !== false,
  };
}

export function designStyles(design: InvoiceDesign) {
  const channels = [1, 3, 5].map(i => parseInt(design.accent.slice(i, i + 2), 16));
  const mix = (white: number, weight: number) => '#' + channels.map(c =>
    Math.round(c * weight + white * (1 - weight)).toString(16).padStart(2, '0')).join('');
  return {
    tint: mix(255, 0.1),
    ink: mix(0, 0.42),
    fontFamily: { sans: 'Arial, Helvetica, sans-serif', serif: 'Georgia, serif', mono: 'Courier New, monospace' }[design.font],
    pdfFont: { sans: 'helvetica', serif: 'times', mono: 'courier' }[design.font],
  };
}
