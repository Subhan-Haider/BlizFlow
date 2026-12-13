'use client';

import { POSTransaction } from '@/services/posService';
import { Button } from '@/components/ui/button';
import { Printer, X } from 'lucide-react';
import { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import Barcode from 'react-barcode';
import posReceiptService, { ReceiptSettings } from '@/services/posReceiptService';
import { useUser } from '@/firebase/auth/use-user';
import receiptThemeService, { ReceiptTheme } from '@/services/receiptThemeService';

interface ReceiptTemplateProps {
  transaction: POSTransaction;
  storeName?: string;
  storeAddress?: string;
  storePhone?: string;
  storeEmail?: string;
  storeWebsite?: string;
  cashierName?: string;
  onClose?: () => void;
  printerSize?: '58mm' | '80mm' | 'letter' | 'a4' | 'custom';
  showQRCode?: boolean;
  receiptSettings?: ReceiptSettings;
  preview?: boolean;
}

export default function ReceiptTemplate({
  transaction,
  storeName = 'BlizFlow',
  storeAddress,
  storePhone,
  storeEmail,
  storeWebsite,
  cashierName,
  onClose,
  printerSize = '80mm',
  showQRCode = false,
  receiptSettings,
  preview = false,
}: ReceiptTemplateProps) {
  const [printPaper, setPrintPaper] = useState<'letter' | 'a4' | 'receipt'>('receipt');
  const [printError, setPrintError] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();
  const [settings, setSettings] = useState<ReceiptSettings | null>(receiptSettings || null);
  const [receiptLink, setReceiptLink] = useState<string>('');
  const [theme, setTheme] = useState<ReceiptTheme | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      if (!preview && user && !receiptSettings) {
        const loadedSettings = await posReceiptService.getReceiptSettings(transaction.userId || user.uid);
        setSettings(loadedSettings);
      } else if (receiptSettings) {
        setSettings(receiptSettings);
      }
    };
    loadSettings();
  }, [user, receiptSettings, transaction.userId, preview]);

  useEffect(() => {
    const loadTheme = async () => {
      if (settings?.receiptThemeId) {
        const loadedTheme = receiptThemeService.getThemeById(settings.receiptThemeId);
        setTheme(loadedTheme);
      } else {
        // Default theme
        setTheme(receiptThemeService.getThemeById('professional-1'));
      }
    };
    loadTheme();
  }, [settings?.receiptThemeId]);

  useEffect(() => {
    const generateLink = async () => {
      if (!preview && user && transaction.id) {
        try {
          const link = await posReceiptService.generateReceiptLink(transaction.id, user.uid);
          setReceiptLink(link);
        } catch (error) {
          console.error('Error generating receipt link:', error);
          // Fallback: generate link client-side
          const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
          if (baseUrl) {
            const token = btoa(`${user.uid}:${transaction.id}`);
            setReceiptLink(`${baseUrl}/pos/receipt/${transaction.id}?token=${token}`);
          }
        }
      }
    };
    generateLink();
  }, [user, transaction.id, preview]);

  // Use settings if available, otherwise use props
  const configuredStoreName = settings?.storeName?.trim();
  const finalStoreName = configuredStoreName && configuredStoreName !== 'Your Store Name' ? configuredStoreName : storeName;
  const finalStoreAddress = settings?.showStoreAddress !== false ? (settings?.storeAddress || storeAddress) : undefined;
  const finalStorePhone = settings?.showStorePhone !== false ? (settings?.storePhone || storePhone) : undefined;
  const finalStoreEmail = settings?.showStoreEmail !== false ? (settings?.storeEmail || storeEmail) : undefined;
  const customWidth = Math.max(30, Math.min(300, Number(settings?.customReceiptWidth) || 80));
  const customHeight = Math.max(40, Math.min(1000, Number(settings?.customReceiptHeight) || 200));
  const finalStoreWebsite = settings?.showWebsite !== false ? (settings?.storeWebsite || storeWebsite) : undefined;
  const showLogo = settings?.showLogo === true && settings?.storeLogo;
  // Show QR code if enabled in settings (default to true if settings not loaded)
  // Generate fallback link if receiptLink not yet loaded
  const qrCodeValue = preview ? 'BlizFlow receipt preview' : receiptLink || (user && transaction.id
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/pos/receipt/${transaction.id}?token=${btoa(`${user.uid}:${transaction.id}`)}`
    : '');
  const showQR = (settings === null || settings?.showQRCode !== false) && !!qrCodeValue;
  // Show barcode if enabled in settings (default to true if settings not loaded)
  const showBarcode = (settings === null || settings?.showBarcode !== false) && !!transaction.transactionNumber;

  // Calculate QR code size (larger for better PNG visibility)
  const getQRCodeSize = () => {
    if (settings?.qrCodeCustomSize) {
      return settings.qrCodeCustomSize;
    }
    const sizeMap: Record<string, number> = {
      small: printerSize === '58mm' ? 100 : printerSize === '80mm' ? 120 : 180,
      medium: printerSize === '58mm' ? 120 : printerSize === '80mm' ? 180 : 250,
      large: printerSize === '58mm' ? 150 : printerSize === '80mm' ? 220 : 300,
    };
    return sizeMap[settings?.qrCodeSize || 'medium'] || 250;
  };

  // Calculate barcode size (larger for better PNG visibility)
  const getBarcodeSize = () => {
    if (settings?.barcodeCustomSize) {
      return {
        width: settings.barcodeCustomSize / 8,
        height: settings.barcodeCustomSize * 4,
        fontSize: settings.barcodeCustomSize,
      };
    }
    const sizeMap: Record<string, { width: number; height: number; fontSize: number }> = {
      small: { width: 1.0, height: 40, fontSize: 12 },
      medium: { width: 1.2, height: 50, fontSize: 14 },
      large: { width: 1.5, height: 60, fontSize: 16 },
    };
    return sizeMap[settings?.barcodeSize || 'medium'] || { width: 1.2, height: 50, fontSize: 14 };
  };

  // Calculate barcode font size
  const getBarcodeFontSize = () => {
    if (settings?.barcodeCustomSize) {
      return `${settings.barcodeCustomSize}px`;
    }
    const sizeMap: Record<string, string> = {
      small: '14px',
      medium: '16px',
      large: '18px',
    };
    return sizeMap[settings?.barcodeSize || 'medium'] || '16px';
  };

  // Format date based on settings
  const formatDate = (date: Date) => {
    const format = settings?.dateFormat || 'MM/DD/YYYY';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    switch (format) {
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`;
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`;
      case 'DD-MM-YYYY':
        return `${day}-${month}-${year}`;
      default: // MM/DD/YYYY
        return `${month}/${day}/${year}`;
    }
  };

  // Format time based on settings
  const formatTime = (date: Date) => {
    const use24h = settings?.timeFormat === '24h';
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24h,
    });
  };

  // Format currency based on settings
  const formatCurrency = (amount: number) => {
    const symbol = settings?.currencySymbol || '$';
    const decimals = settings?.numberDecimals ?? 2;
    const position = settings?.currencyPosition || 'before';
    const formatted = amount.toFixed(decimals);

    return position === 'before' ? `${symbol}${formatted}` : `${formatted}${symbol}`;
  };

  // Get font size helper
  const getFontSize = (type: 'header' | 'body' | 'total') => {
    const sizeMap: Record<string, Record<string, string>> = {
      header: {
        small: '14px',
        medium: '16px',
        large: '18px',
      },
      body: {
        small: '10px',
        medium: '12px',
        large: '14px',
      },
      total: {
        small: '14px',
        medium: '16px',
        large: '18px',
      },
    };

    const setting = type === 'header' ? settings?.headerFontSize
      : type === 'body' ? settings?.bodyFontSize
        : settings?.totalFontSize;
    const customSize = type === 'header' ? settings?.headerCustomFontSize
      : type === 'body' ? settings?.bodyCustomFontSize
        : settings?.totalCustomFontSize;

    if (setting === 'custom' && customSize) {
      return `${customSize}px`;
    }
    return sizeMap[type][setting || 'medium'] || sizeMap[type]['medium'];
  };

  // Get alignment class
  const getAlignmentClass = (type: 'header' | 'item' | 'total' | 'footer') => {
    const alignment = type === 'header' ? settings?.headerAlignment
      : type === 'item' ? settings?.itemAlignment
        : type === 'total' ? settings?.totalAlignment
          : settings?.footerAlignment;

    switch (alignment) {
      case 'left':
        return 'text-left';
      case 'right':
        return 'text-right';
      default:
        return 'text-center';
    }
  };

  // Get logo size
  const getLogoSize = () => {
    if (settings?.logoCustomSize) {
      return settings.logoCustomSize;
    }
    const sizeMap: Record<string, number> = {
      small: 60,
      medium: 80,
      large: 100,
    };
    return sizeMap[settings?.logoSize || 'medium'] || 80;
  };

  // Get logo position class
  const getLogoPositionClass = () => {
    const position = settings?.logoPosition || 'center';
    switch (position) {
      case 'left':
        return 'justify-start';
      case 'right':
        return 'justify-end';
      default:
        return 'justify-center';
    }
  };

  const handlePrint = async () => {
    const receipt = receiptRef.current;
    if (!receipt) return;
    const popup = window.open('', '_blank');
    if (!popup) {
      setPrintError('Allow pop-ups for BlizFlow to print this receipt.');
      return;
    }
    setPrintError('');
    popup.opener = null;
    const printDocument = popup.document;
    printDocument.title = 'Receipt ' + transaction.transactionNumber;

    const styles = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(source => {
      const link = printDocument.createElement('link');
      link.rel = 'stylesheet';
      link.href = source.href;
      return new Promise<void>(resolve => {
        link.onload = link.onerror = () => resolve();
        printDocument.head.append(link);
      });
    });
    for (const source of document.querySelectorAll('style')) {
      printDocument.head.append(printDocument.importNode(source, true));
    }

    const paper = printPaper !== 'receipt' ? printPaper : printerSize;
    const office = paper === 'letter' || paper === 'a4';
    const width = paper === 'custom' ? customWidth + 'mm' : office ? '155mm' : paper;
    const pageSize = paper === 'custom' ? width + ' ' + customHeight + 'mm'
      : paper === 'a4' ? 'A4' : paper === 'letter' ? 'letter' : 'auto';
    const printStyle = printDocument.createElement('style');
    printStyle.textContent = `
      @page { size: ${pageSize}; margin: ${office ? '14mm' : '0'}; }
      body { margin: 0; background: white; }
      [data-receipt-content] {
        width: 100%; max-width: ${width} !important; box-sizing: border-box;
        margin: 0 auto; padding: ${office ? '8mm' : '3mm'};
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
        overflow-wrap: anywhere;
      }
      [data-receipt-content] svg, [data-receipt-content] img { max-width: 100%; }
      [data-receipt-content] tr, [data-receipt-content] svg { break-inside: avoid; }
    `;
    printDocument.head.append(printStyle);
    const content = printDocument.importNode(receipt, true);
    printDocument.body.append(content);
    const images = [...content.querySelectorAll('img')].map(img => {
      img.loading = 'eager';
      return img.decode().catch(() => undefined);
    });
    await Promise.race([
      Promise.all([...styles, ...images]).then(() => printDocument.fonts.ready),
      new Promise(resolve => setTimeout(resolve, 3000)),
    ]);
    if (!popup.closed) {
      popup.focus();
      popup.print();
    }
  };

  const isRefund = transaction.status === 'refunded';
  const lineSubtotal = transaction.items.reduce((sum, item) => sum + Math.round(item.subtotal * 100), 0) / 100;
  const refundAdjustment = Math.round((Math.abs(transaction.total) - (lineSubtotal + transaction.tax - transaction.discount)) * 100) / 100;

  return (
    <div className={preview ? 'min-w-0' : 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'}>
      <div className={preview ? 'min-w-0 overflow-hidden rounded-md border bg-white text-stone-950' : 'bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto'}>
        {!preview && <>
        <div className="p-4 border-b flex items-center justify-between overflow-visible">
          <h2 className="text-xl font-bold">{isRefund ? "Refund receipt" : "Receipt"}</h2>
          <div className="flex flex-wrap gap-2 overflow-visible">
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrint}
              className="min-w-fit whitespace-nowrap overflow-visible"
            >
              <Printer className="h-4 w-4 mr-2 flex-shrink-0" />
              Print
            </Button>
            {onClose && (
              <Button
                size="sm"
                variant="outline"
                onClick={onClose}
                className="min-w-fit whitespace-nowrap overflow-visible"
              >
                <X className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="hidden sm:inline">Cancel</span>
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm">
          <label htmlFor="receipt-paper">Print paper</label>
          <select id="receipt-paper" className="rounded-md border bg-background px-2 py-1" value={printPaper} onChange={event => setPrintPaper(event.target.value as typeof printPaper)}>
            <option value="receipt">Saved receipt size</option>
            <option value="letter">US Letter</option>
            <option value="a4">A4</option>
          </select>
          {printError && <p role="alert" className="w-full text-destructive">{printError}</p>}
        </div>
        </>}
        <div
          ref={receiptRef}
          data-receipt-content={preview ? undefined : true}
          className={`mx-auto my-3 w-full break-words p-3 text-sm ${printerSize === '58mm' ? 'max-w-[58mm]' : printerSize === '80mm' ? 'max-w-[80mm]' : ''}`}
          style={{
            maxWidth: printerSize === 'custom' ? customWidth + 'mm' : undefined,
            fontFamily: theme?.fonts?.body || 'monospace',
            backgroundColor: theme?.styles?.body?.background || '#ffffff',
            color: theme?.styles?.body?.textColor || '#1f2937',
          }}
        >
          {/* Header */}
          <div
            className={`mb-1 ${getAlignmentClass('header')}`}
            style={{
              backgroundColor: theme?.styles?.header?.background || 'transparent',
              color: theme?.styles?.header?.textColor || '#1f2937',
              padding: theme?.styles?.header?.background && !theme?.styles?.header?.background.includes('gradient') ? '8px 12px' : theme?.styles?.header?.background?.includes('gradient') ? '8px 12px' : '0',
              borderRadius: theme?.styles?.header?.background ? '4px' : '0',
              marginBottom: theme?.styles?.header?.background ? '8px' : '4px',
              background: theme?.styles?.header?.background || 'transparent',
            }}
          >
            {showLogo && settings?.storeLogo && (
              <div className={`mb-1 flex ${getLogoPositionClass()}`}>
                <Image
                  src={settings.storeLogo}
                  alt="Store Logo"
                  width={getLogoSize()}
                  height={getLogoSize()}
                  className="object-contain"
                />
              </div>
            )}
            <div
              className="font-bold mb-0.5"
              style={{ fontSize: getFontSize('header') }}
            >
              {finalStoreName}
            </div>
            {finalStoreAddress && (
              <div className="text-xs text-gray-600">{finalStoreAddress}</div>
            )}
            {finalStorePhone && (
              <div className="text-xs text-gray-600">Tel: {finalStorePhone}</div>
            )}
            {finalStoreEmail && (
              <div className="text-xs text-gray-600">Email: {finalStoreEmail}</div>
            )}
            {finalStoreWebsite && (
              <div className="text-xs text-gray-600">{finalStoreWebsite}</div>
            )}
            {settings?.businessNumber && <div className="text-xs">Business number: {settings.businessNumber}</div>}
            {settings?.gstNumber && <div className="text-xs">GST: {settings.gstNumber}</div>}
            {settings?.hstNumber && <div className="text-xs">HST: {settings.hstNumber}</div>}
            {settings?.taxId && settings?.showTaxId && (
              <div className="text-xs text-gray-600">Tax ID: {settings.taxId}</div>
            )}
            {settings?.registrationNumber && settings?.showRegistrationNumber && (
              <div className="text-xs text-gray-600">Reg: {settings.registrationNumber}</div>
            )}
          </div>

          <div
            className="border-t border-dashed my-1"
            style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
          ></div>

          {/* Transaction Info */}
          <div
            className="mb-1"
            style={{ fontSize: getFontSize('body') }}
          >
            {settings?.showDate !== false && (
              <div>{settings?.labelDate || 'Date'}: {formatDate(transaction.createdAt)}</div>
            )}
            {settings?.showTime !== false && (
              <div>{settings?.labelTime || 'Time'}: {formatTime(transaction.createdAt)}</div>
            )}
            {settings?.showReceiptNumber !== false && (
              <div>{settings?.labelReceiptNumber || 'Receipt #'}: {transaction.transactionNumber}</div>
            )}
            {settings?.showCashier !== false && cashierName && (
              <div>{settings?.labelCashier || 'Cashier'}: {cashierName}</div>
            )}
            {settings?.showCustomerName !== false && transaction.customerName && (
              <div>{settings?.labelCustomer || 'Customer'}: {transaction.customerName}</div>
            )}
            {transaction.customerEmail && settings?.showCustomerEmail && (
              <div>Email: {transaction.customerEmail}</div>
            )}
            {transaction.customerPhone && settings?.showCustomerPhone && (
              <div>Phone: {transaction.customerPhone}</div>
            )}
            {transaction.status === 'refunded' && (
              <div className="text-red-600 font-semibold">REFUND RECEIPT</div>
            )}
          </div>

          <div
            className="border-t border-dashed my-1"
            style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
          ></div>

          {/* Items */}
          {settings?.showItems !== false && (
            <table
              className={`w-full mb-1 ${getAlignmentClass('item')}`}
              style={{
                fontSize: getFontSize('body'),
                borderColor: theme?.styles?.table?.borderColor || '#e5e7eb',
              }}
            >
              <thead>
                <tr
                  className="border-b border-dashed"
                  style={{
                    borderColor: theme?.styles?.table?.borderColor || '#e5e7eb',
                    background: theme?.styles?.table?.headerBackground || 'transparent',
                  }}
                >
                  <th
                    className={`pb-0.5 ${getAlignmentClass('item') === 'text-left' ? 'text-left' : getAlignmentClass('item') === 'text-right' ? 'text-right' : 'text-center'}`}
                    style={{
                      color: theme?.styles?.table?.headerTextColor || '#1f2937',
                      padding: theme?.styles?.table?.headerBackground ? '4px 8px' : '0',
                    }}
                  >
                    {settings?.labelItems || 'Item'}
                  </th>
                  <th
                    className="text-center pb-0.5"
                    style={{
                      color: theme?.styles?.table?.headerTextColor || '#1f2937',
                      padding: theme?.styles?.table?.headerBackground ? '4px 8px' : '0',
                    }}
                  >
                    Qty
                  </th>
                  <th
                    className="text-right pb-0.5"
                    style={{
                      color: theme?.styles?.table?.headerTextColor || '#1f2937',
                      padding: theme?.styles?.table?.headerBackground ? '4px 8px' : '0',
                    }}
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {transaction.items.map((item, index) => (
                  <tr
                    key={index}
                    className="border-b border-dashed"
                    style={{
                      borderColor: theme?.styles?.table?.borderColor || '#e5e7eb',
                      backgroundColor: theme?.styles?.table?.rowBackground || 'transparent',
                    }}
                  >
                    <td
                      className="py-0.5"
                      style={{ color: theme?.styles?.table?.rowTextColor || '#1f2937' }}
                    >
                      <div className="font-medium">{item.name}</div>
                      {settings?.showItemDescription !== false && settings?.showItemTimestamp && item.timestamp && (
                        <div
                          style={{
                            fontSize: `calc(${getFontSize('body')} - 2px)`,
                            color: theme?.styles?.table?.rowTextColor || '#6b7280',
                          }}
                        >
                          <span className="">
                            @ {formatTime(new Date(item.timestamp))}
                          </span>
                        </div>
                      )}
                    </td>
                    <td
                      className="text-center py-0.5"
                      style={{ color: theme?.styles?.table?.rowTextColor || '#1f2937' }}
                    >
                      {item.quantity}
                    </td>
                    <td
                      className="text-right py-0.5"
                      style={{ color: theme?.styles?.table?.rowTextColor || '#1f2937' }}
                    >
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div
            className="border-t border-dashed my-1"
            style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
          ></div>

          {/* Totals */}
          <div
            className={`space-y-0 ${getAlignmentClass('total')}`}
            style={{ fontSize: getFontSize('body') }}
          >
            {settings?.showSubtotal !== false && (
              <div className="flex justify-between">
                <span>{settings?.labelSubtotal || 'Subtotal'}:</span>
                <span>{formatCurrency(isRefund ? lineSubtotal : transaction.subtotal)}</span>
              </div>
            )}
            {settings?.showTax !== false && transaction.tax > 0 && (
              <div className="flex justify-between">
                <span>{settings?.labelTax || 'Tax'}:</span>
                <span>{formatCurrency(transaction.tax)}</span>
              </div>
            )}
            {settings?.showDiscount !== false && transaction.discount > 0 && (
              <div className="flex justify-between text-red-600">
                <span>{settings?.labelDiscount || 'Discount'}:</span>
                <span>-{formatCurrency(transaction.discount)}</span>
              </div>
            )}
            {isRefund && refundAdjustment !== 0 && (
              <div className="flex justify-between">
                <span>Refund adjustment:</span>
                <span>{refundAdjustment < 0 ? '−' : ''}{formatCurrency(Math.abs(refundAdjustment))}</span>
              </div>
            )}
            {settings?.showTotal !== false && (
              <div
                className="border-t border-dashed pt-0.5 mt-0.5"
                style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
              >
                <div
                  className="flex justify-between font-bold"
                  style={{ fontSize: getFontSize('total') }}
                >
                  <span>{isRefund ? 'Amount refunded' : settings?.labelTotal || 'TOTAL'}:</span>
                  <span>{formatCurrency(isRefund ? Math.abs(transaction.total) : transaction.total)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Payment Info */}
          {(settings?.showPaymentMethod !== false || settings?.showCashReceived !== false || settings?.showChange !== false) && (
            <div
              className="border-t border-dashed mt-1 pt-1"
              style={{
                borderColor: theme?.styles?.body?.borderColor || '#e5e7eb',
                fontSize: getFontSize('body')
              }}
            >
              {settings?.showPaymentMethod !== false && (
                <div>{settings?.labelPayment || 'Payment'}: {transaction.paymentMethod.toUpperCase()}</div>
              )}
              {settings?.showCashReceived !== false && transaction.cashReceived && (
                <div>{settings?.labelCashReceived || 'Cash Received'}: {formatCurrency(transaction.cashReceived)}</div>
              )}
              {settings?.showChange !== false && transaction.change && transaction.change > 0 && (
                <div>{settings?.labelChange || 'Change'}: {formatCurrency(transaction.change)}</div>
              )}
            </div>
          )}

          {/* Barcode/QR Code */}
          {(showBarcode || showQR) && (
            <div
              className="border-t border-dashed my-1 pt-1"
              style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
            >
              {showBarcode && (() => {
                const barcodeSize = getBarcodeSize();
                return (
                  <div className={`mb-1 ${getAlignmentClass('header')}`}>
                    <div className="text-sm mb-1 font-semibold" style={{ fontSize: getFontSize('body') }}>
                      {settings?.labelBarcode || 'Barcode'}:
                    </div>
                    <div className="barcode-container flex w-full justify-center py-2 [&>svg]:h-auto [&>svg]:max-w-full">
                        <Barcode
                          value={transaction.transactionNumber}
                          format="CODE128"
                          width={barcodeSize.width}
                          height={barcodeSize.height}
                          fontSize={barcodeSize.fontSize}
                          displayValue={false}
                          background="transparent"
                          lineColor="#000000"
                          margin={0}
                        />
                    </div>
                    <div
                      className="barcode-text break-all text-center opacity-80"
                      style={{ fontSize: getBarcodeFontSize() }}
                    >
                      {transaction.transactionNumber}
                    </div>
                  </div>
                );
              })()}
              {showQR && qrCodeValue && (
                <div className={`mt-1 qrcode-container ${getAlignmentClass('header')}`}>
                  <div className="text-sm mb-0.5 font-semibold" style={{ fontSize: getFontSize('body') }}>
                    {preview ? 'Sample receipt QR code' : settings?.labelQRCode || 'Scan to view receipt online'}:
                  </div>
                  <div className="flex justify-center items-center py-2">
                      <QRCodeSVG
                        value={qrCodeValue}
                        size={getQRCodeSize()}
                        level="M"
                        includeMargin={true}
                      />
                  </div>
                </div>
              )}
            </div>
          )}

          <div
            className="border-t border-dashed my-1"
            style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
          ></div>

          {/* Footer */}
          {settings?.showFooterMessage !== false && (
            <div
              className={`mt-1 ${getAlignmentClass('footer')}`}
              style={{
                fontSize: theme?.styles?.footer?.fontSize || getFontSize('body'),
                color: theme?.styles?.footer?.textColor || '#6b7280',
                backgroundColor: theme?.styles?.footer?.background || 'transparent',
                padding: theme?.styles?.footer?.background && !theme?.styles?.footer?.background.includes('gradient') ? '8px 12px' : theme?.styles?.footer?.background?.includes('gradient') ? '8px 12px' : '0',
                borderRadius: theme?.styles?.footer?.background ? '4px' : '0',
                background: theme?.styles?.footer?.background || 'transparent',
              }}
            >
              {transaction.status === 'refunded' ? (
                <>
                  <div className="text-red-600 font-semibold">REFUND PROCESSED</div>
                  <div className="mt-0.5">Thank you</div>
                </>
              ) : (
                <>
                  {settings?.footerMessage && (
                    <div>{settings.footerMessage}</div>
                  )}
                  {!settings?.footerMessage && (
                    <div>Thank you for your purchase!</div>
                  )}
                  {settings?.showReturnPolicy && settings?.returnPolicy && (
                    <div className="mt-1" style={{ fontSize: `calc(${getFontSize('body')} - 2px)` }}>
                      {settings.returnPolicy}
                    </div>
                  )}
                  {settings?.showWarrantyInfo && settings?.warrantyInfo && (
                    <div className="mt-1" style={{ fontSize: `calc(${getFontSize('body')} - 2px)` }}>
                      {settings.warrantyInfo}
                    </div>
                  )}
                  {!settings?.footerMessage && (
                    <div className="mt-1">Visit us again</div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

