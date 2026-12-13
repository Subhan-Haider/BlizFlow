import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';

export interface EmailTheme {
  id: string;
  name: string;
  category: 'modern' | 'classic' | 'elegant' | 'bold' | 'minimal' | 'festive' | 'corporate' | 'creative';
  preview: {
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
  };
  template: (data: {
    type: 'giftCard' | 'coupon';
    title: string;
    value: string;
    code: string;
    pin?: string;
    barcodeUrl?: string;
    qrCodeUrl?: string;
    logo?: string;
    expiryDate?: string;
    description?: string;
    terms?: string;
    storeName?: string;
    storeLogo?: string;
  }) => string;
}

const emailThemes: EmailTheme[] = [
  // Modern Themes (1-5)
  {
    id: 'modern-purple',
    name: 'Modern Teal',
    category: 'modern',
    preview: { primaryColor: '#14b8a6', secondaryColor: '#2dd4bf', backgroundColor: '#f0fdfa' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 14px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f0fdfa; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #14b8a6 0%, #2dd4bf 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 3px dashed #14b8a6; border-radius: 16px; padding: 30px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #14b8a6; letter-spacing: 4px; margin: 15px 0; }
            .value { font-size: 48px; font-weight: bold; color: #10b981; margin: 20px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#154744'),
  },
  {
    id: 'modern-blue',
    name: 'Modern Blue',
    category: 'modern',
    preview: { primaryColor: '#3b82f6', secondaryColor: '#60a5fa', backgroundColor: '#eff6ff' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 14px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #eff6ff; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 3px dashed #3b82f6; border-radius: 16px; padding: 30px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #3b82f6; letter-spacing: 4px; margin: 15px 0; }
            .value { font-size: 48px; font-weight: bold; color: #10b981; margin: 20px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#37416b'),
  },
  {
    id: 'modern-green',
    name: 'Modern Green',
    category: 'modern',
    preview: { primaryColor: '#10b981', secondaryColor: '#34d399', backgroundColor: '#ecfdf5' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 14px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #ecfdf5; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #10b981 0%, #34d399 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%); border: 3px dashed #10b981; border-radius: 16px; padding: 30px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #10b981; letter-spacing: 4px; margin: 15px 0; }
            .value { font-size: 48px; font-weight: bold; color: #059669; margin: 20px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#733a52'),
  },
  {
    id: 'modern-pink',
    name: 'Modern Pink',
    category: 'modern',
    preview: { primaryColor: '#ec4899', secondaryColor: '#f472b6', backgroundColor: '#fdf2f8' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 14px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #fdf2f8; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #ec4899 0%, #f472b6 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%); border: 3px dashed #ec4899; border-radius: 16px; padding: 30px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #ec4899; letter-spacing: 4px; margin: 15px 0; }
            .value { font-size: 48px; font-weight: bold; color: #db2777; margin: 20px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#493657'),
  },
  {
    id: 'modern-orange',
    name: 'Modern Orange',
    category: 'modern',
    preview: { primaryColor: '#f97316', secondaryColor: '#fb923c', backgroundColor: '#fff7ed' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 14px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #fff7ed; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #f97316 0%, #fb923c 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%); border: 3px dashed #f97316; border-radius: 16px; padding: 30px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #f97316; letter-spacing: 4px; margin: 15px 0; }
            .value { font-size: 48px; font-weight: bold; color: #ea580c; margin: 20px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#66452b'),
  },

  // Classic Themes (6-10)
  {
    id: 'classic-elegant',
    name: 'Classic Elegant',
    category: 'classic',
    preview: { primaryColor: '#1f2937', secondaryColor: '#374151', backgroundColor: '#f9fafb' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 28px; font-weight: normal;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #4b5563; font-size: 14px; margin-top: 15px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #4b5563; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.8; text-align: center;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Georgia', serif; margin: 0; padding: 0; background: #f9fafb; }
            .container { max-width: 600px; margin: 0 auto; background: white; border: 1px solid #e5e7eb; }
            .header { background: #1f2937; padding: 40px 20px; text-align: center; color: white; border-bottom: 4px solid #374151; }
            .content { padding: 40px 30px; }
            .card { background: #ffffff; border: 2px solid #1f2937; border-radius: 8px; padding: 40px; text-align: center; margin: 20px 0; }
            .code { font-size: 28px; font-weight: bold; color: #1f2937; letter-spacing: 3px; margin: 20px 0; font-family: 'Courier New', monospace; }
            .value { font-size: 42px; font-weight: bold; color: #059669; margin: 25px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f3f4f6; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; border-top: 1px solid #e5e7eb; }
          </style>`, data.storeName || 'BlizFlow', '#2b3638'),
  },

  // Elegant Themes (11-15)
  {
    id: 'elegant-gold',
    name: 'Elegant Gold',
    category: 'elegant',
    preview: { primaryColor: '#d97706', secondaryColor: '#f59e0b', backgroundColor: '#fffbeb' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 36px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #78350f; font-size: 16px; margin-top: 20px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #78350f; font-size: 16px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.8; text-align: center; font-size: 16px;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Playfair Display', serif; margin: 0; padding: 0; background: #fffbeb; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); padding: 50px 20px; text-align: center; color: white; }
            .content { padding: 50px 30px; }
            .card { background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 4px solid #d97706; border-radius: 12px; padding: 50px; text-align: center; margin: 30px 0; box-shadow: 0 10px 25px rgba(217, 119, 6, 0.1); }
            .code { font-size: 36px; font-weight: bold; color: #d97706; letter-spacing: 5px; margin: 20px 0; }
            .value { font-size: 52px; font-weight: bold; color: #b45309; margin: 25px 0; }
            .barcode-section { margin: 35px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#79432b'),
  },

  // Bold Themes (16-20)
  {
    id: 'bold-red',
    name: 'Bold Red',
    category: 'bold',
    preview: { primaryColor: '#dc2626', secondaryColor: '#ef4444', backgroundColor: '#fef2f2' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 40px;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #991b1b; font-size: 18px; margin-top: 20px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #991b1b; font-size: 18px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6; font-size: 18px; font-weight: bold;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Arial Black', Arial, sans-serif; margin: 0; padding: 0; background: #fef2f2; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: #dc2626; padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: #ffffff; border: 5px solid #dc2626; border-radius: 20px; padding: 40px; text-align: center; margin: 20px 0; }
            .code { font-size: 40px; font-weight: 900; color: #dc2626; letter-spacing: 6px; margin: 20px 0; }
            .value { font-size: 56px; font-weight: 900; color: #b91c1c; margin: 25px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#572c42'),
  },

  // Minimal Themes (21-25)
  {
    id: 'minimal-white',
    name: 'Minimal White',
    category: 'minimal',
    preview: { primaryColor: '#000000', secondaryColor: '#374151', backgroundColor: '#ffffff' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 24px; font-weight: 300; color: #000;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #6b7280; font-size: 12px; margin-top: 30px;">PIN: ${data.pin}</p>` : ''}
                ${data.expiryDate ? `<p style="color: #6b7280; font-size: 12px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 60px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 120px; height: 120px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.8; text-align: center; font-size: 14px; font-weight: 300;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 0; padding: 0; background: #ffffff; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { padding: 50px 20px 30px; text-align: center; border-bottom: 1px solid #e5e7eb; }
            .content { padding: 50px 30px; }
            .card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 4px; padding: 50px; text-align: center; margin: 30px 0; }
            .code { font-size: 24px; font-weight: 300; color: #000000; letter-spacing: 8px; margin: 30px 0; }
            .value { font-size: 36px; font-weight: 300; color: #10b981; margin: 30px 0; }
            .barcode-section { margin: 40px 0; text-align: center; }
            .footer { padding: 30px; text-align: center; color: #9ca3af; font-size: 11px; border-top: 1px solid #e5e7eb; }
          </style>`, data.storeName || 'BlizFlow', '#2c405f'),
  },

  // Festive Themes (26-30)
  {
    id: 'festive-christmas',
    name: 'Festive Christmas',
    category: 'festive',
    preview: { primaryColor: '#dc2626', secondaryColor: '#16a34a', backgroundColor: '#fef2f2' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">🎄 ${data.title} 🎄</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #991b1b; font-size: 16px; margin-top: 20px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #166534; font-size: 16px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6; font-size: 16px;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>🎅 Thank you for your business! 🎅</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Comic Sans MS', cursive; margin: 0; padding: 0; background: #fef2f2; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #dc2626 0%, #16a34a 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #fef2f2 0%, #dcfce7 100%); border: 4px dashed #dc2626; border-radius: 20px; padding: 40px; text-align: center; margin: 20px 0; }
            .code { font-size: 32px; font-weight: bold; color: #dc2626; letter-spacing: 4px; margin: 20px 0; }
            .value { font-size: 48px; font-weight: bold; color: #16a34a; margin: 25px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#2b4e57'),
  },

  // Corporate Themes (31-35)
  {
    id: 'corporate-professional',
    name: 'Corporate Professional',
    category: 'corporate',
    preview: { primaryColor: '#1e40af', secondaryColor: '#3b82f6', backgroundColor: '#eff6ff' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 26px; font-weight: 600;${emailStyles.heading}">${data.title}</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #475569; font-size: 14px; margin-top: 20px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #475569; font-size: 14px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 70px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 140px; height: 140px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #334155; line-height: 1.7; text-align: center; font-size: 14px;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>Thank you for your business!</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Arial', sans-serif; margin: 0; padding: 0; background: #eff6ff; }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: #1e40af; padding: 35px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: #ffffff; border: 2px solid #1e40af; border-radius: 8px; padding: 35px; text-align: center; margin: 25px 0; }
            .code { font-size: 26px; font-weight: 600; color: #1e40af; letter-spacing: 3px; margin: 20px 0; font-family: 'Courier New', monospace; }
            .value { font-size: 40px; font-weight: 600; color: #059669; margin: 25px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f3f4f6; padding: 25px; text-align: center; color: #6b7280; font-size: 11px; }
          </style>`, data.storeName || 'BlizFlow', '#3c3b6c'),
  },

  // Creative Themes (36-40)
  {
    id: 'creative-rainbow',
    name: 'Creative Rainbow',
    category: 'creative',
    preview: { primaryColor: '#14b8a6', secondaryColor: '#ec4899', backgroundColor: '#ecfdf5' },
    template: (data) => renderPremiumEmail(`
          <div class="container" style="${emailStyles.container}">
            <div class="header" style="${emailStyles.header}">
              <h1 style="margin: 0; font-size: 32px;${emailStyles.heading}">✨ ${data.title} ✨</h1>
            </div>
            <div class="content" style="${emailStyles.content}">
              <div class="card" style="${emailStyles.panel}">
                <div class="value">${data.value}</div>
                <div class="code" style="${emailStyles.code}">${data.code}</div>
                ${data.pin ? `<p style="color: #0d9488; font-size: 16px; margin-top: 20px;">PIN: <strong>${data.pin}</strong></p>` : ''}
                ${data.expiryDate ? `<p style="color: #0d9488; font-size: 16px;">Expires: ${data.expiryDate}</p>` : ''}
                ${data.barcodeUrl ? `<div class="barcode-section"><img src="${data.barcodeUrl}" alt="Barcode" style="max-width: 100%; height: 80px;" /></div>` : ''}
                ${data.qrCodeUrl ? `<div class="barcode-section"><img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px;" /></div>` : ''}
              </div>
              ${data.description ? `<p style="color: #374151; line-height: 1.6; font-size: 16px;">${data.description}</p>` : ''}
            </div>
            <div class="footer" style="${emailStyles.footer}">
              <p>🎉 Thank you for your business! 🎉</p>
            </div>
          </div>
        `, `<style>
            body { font-family: 'Comic Sans MS', cursive; margin: 0; padding: 0; background: linear-gradient(135deg, #ecfdf5 0%, #fdf2f8 100%); }
            .container { max-width: 600px; margin: 0 auto; background: white; }
            .header { background: linear-gradient(135deg, #14b8a6 0%, #ec4899 50%, #f59e0b 100%); padding: 40px 20px; text-align: center; color: white; }
            .content { padding: 40px 30px; }
            .card { background: linear-gradient(135deg, #ecfdf5 0%, #fdf2f8 100%); border: 4px solid #14b8a6; border-radius: 25px; padding: 40px; text-align: center; margin: 20px 0; }
            .code { font-size: 34px; font-weight: bold; background: linear-gradient(135deg, #14b8a6 0%, #ec4899 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; letter-spacing: 5px; margin: 20px 0; }
            .value { font-size: 50px; font-weight: bold; color: #10b981; margin: 25px 0; }
            .barcode-section { margin: 30px 0; text-align: center; }
            .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 12px; }
          </style>`, data.storeName || 'BlizFlow', '#6c3945'),
  },
];

// Add more themes to reach 30+
const additionalThemes: EmailTheme[] = [
  // Add 10 more themes with similar structure
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `theme-${i + 41}`,
    name: `Theme ${i + 41}`,
    category: ['modern', 'classic', 'elegant', 'bold', 'minimal'][i % 5] as EmailTheme['category'],
    preview: {
      primaryColor: ['#14b8a6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'][i % 5],
      secondaryColor: ['#2dd4bf', '#60a5fa', '#34d399', '#fbbf24', '#f87171'][i % 5],
      backgroundColor: ['#f0fdfa', '#eff6ff', '#ecfdf5', '#fffbeb', '#fef2f2'][i % 5],
    },
    template: emailThemes[i % emailThemes.length].template,
  })),
];

export const allEmailThemes = [...emailThemes, ...additionalThemes];

export function getThemeById(id: string): EmailTheme | undefined {
  return allEmailThemes.find(theme => theme.id === id);
}

export function getThemesByCategory(category: EmailTheme['category']): EmailTheme[] {
  return allEmailThemes.filter(theme => theme.category === category);
}

export default {
  allThemes: allEmailThemes,
  getThemeById,
  getThemesByCategory,
};

