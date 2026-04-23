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
  printerSize?: '58mm' | '80mm' | 'a4';
  showQRCode?: boolean;
  receiptSettings?: ReceiptSettings;
}

export default function ReceiptTemplate({
  transaction,
  storeName = 'Your Store Name',
  storeAddress = '123 Main Street, City',
  storePhone = '+1 123-456-7890',
  storeEmail,
  storeWebsite,
  cashierName,
  onClose,
  printerSize = '80mm',
  showQRCode = false,
  receiptSettings,
}: ReceiptTemplateProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();
  const [settings, setSettings] = useState<ReceiptSettings | null>(receiptSettings || null);
  const [receiptLink, setReceiptLink] = useState<string>('');
  const [theme, setTheme] = useState<ReceiptTheme | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      if (user && !receiptSettings) {
        const loadedSettings = await posReceiptService.getReceiptSettings(user.uid);
        setSettings(loadedSettings);
      } else if (receiptSettings) {
        setSettings(receiptSettings);
      }
    };
    loadSettings();
  }, [user, receiptSettings]);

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
      if (user && transaction.id) {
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
  }, [user, transaction.id]);

  // Use settings if available, otherwise use props
  const finalStoreName = settings?.storeName || storeName;
  const finalStoreAddress = settings?.showStoreAddress !== false ? (settings?.storeAddress || storeAddress) : undefined;
  const finalStorePhone = settings?.showStorePhone !== false ? (settings?.storePhone || storePhone) : undefined;
  const finalStoreEmail = settings?.showStoreEmail !== false ? (settings?.storeEmail || storeEmail) : undefined;
  const finalStoreWebsite = settings?.showWebsite !== false ? (settings?.storeWebsite || storeWebsite) : undefined;
  const showLogo = settings?.showLogo === true && settings?.storeLogo;
  // Show QR code if enabled in settings (default to true if settings not loaded)
  // Generate fallback link if receiptLink not yet loaded
  const qrCodeValue = receiptLink || (user && transaction.id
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

  const handlePrint = () => {
    if (receiptRef.current) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        const isThermal = printerSize === '58mm' || printerSize === '80mm';
        const width = isThermal ? (printerSize === '58mm' ? '58mm' : '80mm') : '210mm';
        const headerBg = theme?.styles?.header?.background || 'transparent';
        const headerText = theme?.styles?.header?.textColor || '#1f2937';
        const bodyBg = theme?.styles?.body?.background || '#ffffff';
        const bodyText = theme?.styles?.body?.textColor || '#1f2937';
        const borderColor = theme?.styles?.body?.borderColor || '#e5e7eb';
        const tableHeaderBg = theme?.styles?.table?.headerBackground || 'transparent';
        const tableHeaderText = theme?.styles?.table?.headerTextColor || '#1f2937';
        const tableRowBg = theme?.styles?.table?.rowBackground || 'transparent';
        const tableRowText = theme?.styles?.table?.rowTextColor || '#1f2937';
        const tableBorder = theme?.styles?.table?.borderColor || '#e5e7eb';
        const footerBg = theme?.styles?.footer?.background || 'transparent';
        const footerText = theme?.styles?.footer?.textColor || '#6b7280';
        const headingFont = theme?.fonts?.heading || 'Arial, sans-serif';
        const bodyFont = theme?.fonts?.body || 'Courier New, monospace';

        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Receipt - ${transaction.transactionNumber}</title>
              <style>
                @media print {
                  @page {
                    size: ${width} auto;
                    margin: 0;
                  }
                }
                body {
                  font-family: ${bodyFont};
                  width: ${width};
                  margin: 0;
                  padding: ${isThermal ? '10px' : '20px'};
                  font-size: ${isThermal ? '12px' : '14px'};
                  line-height: 1.4;
                  background-color: ${bodyBg};
                  color: ${bodyText};
                }
                .header {
                  text-align: center;
                  margin-bottom: 10px;
                }
                .store-name {
                  font-weight: bold;
                  font-size: ${isThermal ? '14px' : '18px'};
                  margin-bottom: 5px;
                }
                .store-info {
                  font-size: ${isThermal ? '10px' : '12px'};
                  margin-bottom: 10px;
                }
                .divider {
                  border-top: 1px dashed #000;
                  margin: 10px 0;
                }
                .transaction-info {
                  font-size: ${isThermal ? '10px' : '12px'};
                  margin-bottom: 10px;
                }
                .items-table {
                  width: 100%;
                  margin: 10px 0;
                  font-size: ${isThermal ? '10px' : '12px'};
                }
                .items-table td {
                  padding: 3px 0;
                }
                .item-name {
                  width: ${isThermal ? '50%' : '60%'};
                }
                .item-qty {
                  text-align: center;
                  width: ${isThermal ? '15%' : '10%'};
                }
                .item-price {
                  text-align: right;
                  width: ${isThermal ? '35%' : '30%'};
                }
                .totals {
                  margin-top: 10px;
                  font-size: ${isThermal ? '11px' : '13px'};
                }
                .total-row {
                  display: flex;
                  justify-content: space-between;
                  margin: 5px 0;
                }
                .grand-total {
                  font-weight: bold;
                  font-size: ${isThermal ? '14px' : '16px'};
                  border-top: 1px dashed #000;
                  padding-top: 5px;
                  margin-top: 5px;
                }
                .footer {
                  text-align: center;
                  margin-top: 15px;
                  font-size: ${isThermal ? '10px' : '12px'};
                }
                .payment-info {
                  margin-top: 10px;
                  font-size: ${isThermal ? '10px' : '12px'};
                }
                .barcode-container, .qrcode-container {
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  margin: 10px 0;
                  width: 100%;
                }
                .barcode-container svg, .qrcode-container svg {
                  max-width: 100%;
                  height: auto !important;
                }
                .barcode-text {
                  font-family: monospace;
                  font-weight: bold;
                  text-align: center;
                  word-break: break-all;
                  margin-top: 5px;
                }
              </style>
            </head>
            <body>
              ${receiptRef.current.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
        }, 250);
      }
    }
  };


  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between overflow-visible">
          <h2 className="text-xl font-bold">Receipt</h2>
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

        <div
          ref={receiptRef}
          data-receipt-content
          className={`p-2 text-sm ${printerSize === '58mm' ? 'max-w-[58mm]' : printerSize === '80mm' ? 'max-w-[80mm]' : ''}`}
          style={{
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
                <span>{formatCurrency(transaction.subtotal)}</span>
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
            {settings?.showTotal !== false && (
              <div
                className="border-t border-dashed pt-0.5 mt-0.5"
                style={{ borderColor: theme?.styles?.body?.borderColor || '#e5e7eb' }}
              >
                <div
                  className="flex justify-between font-bold"
                  style={{ fontSize: getFontSize('total') }}
                >
                  <span>{settings?.labelTotal || 'TOTAL'}:</span>
                  <span>{formatCurrency(transaction.total)}</span>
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
                    <div className="barcode-container py-2">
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
                      className="barcode-text opacity-80"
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
                    {settings?.labelQRCode || 'Scan to view receipt online'}:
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

