'use client';

import { useState, useRef } from 'react';
import { Copy, Check, Download, Mail, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from 'qrcode.react';
import Barcode from 'react-barcode';
import Image from 'next/image';

// Type assertion for react-barcode component
const BarcodeComponent = Barcode as any;
import { toast } from 'sonner';
import html2canvas from 'html2canvas';

interface DigitalRewardCardProps {
  type: 'coupon' | 'giftCard';
  title: string;
  value: string; // e.g., "$50 DIGITAL CREDIT" or "20% OFF"
  code: string;
  pin?: string;
  barcode?: string;
  logo?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  onCopy?: () => void;
  onDownload?: () => void;
  onEmail?: () => void;
  showRedeemButton?: boolean;
  redeemButtonText?: string;
  onRedeem?: () => void;
  showQRCode?: boolean; // Control QR code visibility
}

export default function DigitalRewardCard({
  type,
  title,
  value,
  code,
  pin,
  barcode,
  logo,
  backgroundImage,
  backgroundColor = '#ffffff',
  textColor = '#000000',
  accentColor = '#fbbf24',
  onCopy,
  onDownload,
  onEmail,
  showRedeemButton = false,
  redeemButtonText = 'REDEEM YOUR REWARD',
  onRedeem,
  showQRCode = true, // Default to showing QR code
}: DigitalRewardCardProps) {
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Code copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
    if (onCopy) onCopy();
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    
    try {
      toast.loading('Generating image...');
      
      // Wait for images to load
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Wait for all images within the card to load
      const images = cardRef.current.querySelectorAll('img');
      await Promise.all(
        Array.from(images).map(
          (img) =>
            new Promise((resolve) => {
              if (img.complete) {
                resolve(null);
              } else {
                img.onload = () => resolve(null);
                img.onerror = () => resolve(null);
              }
            })
        )
      );
      
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: backgroundColor,
        useCORS: true,
        logging: false,
      } as any);
      
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${type}-${code}.png`;
      link.href = url;
      link.click();
      
      toast.dismiss();
      toast.success('Image downloaded!');
      if (onDownload) onDownload();
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to download image');
      console.error('Error downloading card:', error);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Card Display */}
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-xl shadow-2xl"
        style={{
          backgroundColor: backgroundColor,
          color: textColor,
        }}
      >
        {/* Header Banner */}
        <div 
          className="px-6 py-4 text-center"
          style={{
            backgroundColor: '#374151',
            color: '#ffffff',
          }}
        >
          <div className="text-sm font-bold uppercase tracking-wider">
            <span className="text-white">YOUR </span>
            <span style={{ color: accentColor }}>DIGITAL {type === 'coupon' ? 'COUPON' : 'REWARD'}</span>
          </div>
        </div>

        {/* Main Content */}
        <div className="relative">
          {/* Background Image/Logo Section */}
          {(backgroundImage || logo) && (
            <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
              {backgroundImage ? (
                <Image
                  src={backgroundImage}
                  alt="Background"
                  fill
                  className="object-cover"
                />
              ) : logo ? (
                <div className="flex items-center justify-center h-full">
                  <Image
                    src={logo}
                    alt="Logo"
                    width={200}
                    height={100}
                    className="object-contain max-w-[80%] max-h-[80%]"
                  />
                </div>
              ) : null}
            </div>
          )}

          {/* Value Display */}
          <div className="px-6 py-6 text-center">
            <div 
              className="text-4xl font-bold mb-6"
              style={{ color: textColor }}
            >
              {value}
            </div>

            {/* Barcode */}
            {barcode && (
              <div className="mb-6">
                <div className="flex justify-center mb-2">
                  <BarcodeComponent
                    value={barcode}
                    format="CODE128"
                    width={2.5}
                    height={80}
                    fontSize={16}
                    displayValue={true}
                    background="transparent"
                    lineColor={textColor}
                  />
                </div>
                <div 
                  className="text-xs font-mono text-center break-all"
                  style={{ color: textColor }}
                >
                  {barcode}
                </div>
              </div>
            )}

            {/* Code Section */}
            <div className="mb-4">
              <div 
                className="text-sm font-semibold mb-2"
                style={{ color: '#6b7280' }}
              >
                YOUR CODE
              </div>
              <div className="flex items-center justify-center gap-3">
                <div 
                  className="text-2xl font-bold font-mono"
                  style={{ color: textColor }}
                >
                  {code}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="h-8 px-3 border-2"
                  style={{ borderColor: textColor, color: textColor }}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span className="ml-2 hidden sm:inline">COPY CODE</span>
                </Button>
              </div>
            </div>

            {/* PIN Section */}
            {pin && (
              <div className="mb-6">
                <div 
                  className="text-sm font-semibold mb-2"
                  style={{ color: '#6b7280' }}
                >
                  YOUR PIN
                </div>
                <div 
                  className="text-2xl font-bold font-mono"
                  style={{ color: textColor }}
                >
                  {pin}
                </div>
              </div>
            )}

            {/* QR Code */}
            {showQRCode && (
              <div className="mb-6 flex justify-center">
                <div className="p-3 bg-white rounded-lg">
                  <QRCodeSVG
                    value={code}
                    size={120}
                    level="M"
                    includeMargin={true}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Redeem Button */}
          {showRedeemButton && (
            <div className="px-6 pb-6">
              <Button
                onClick={onRedeem}
                className="w-full h-12 rounded-lg font-bold text-base"
                style={{
                  backgroundColor: textColor,
                  color: backgroundColor,
                }}
              >
                {redeemButtonText}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 mt-4 justify-center">
        {onDownload && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="min-w-fit whitespace-nowrap"
          >
            <Download className="h-4 w-4 mr-2" />
            Download PNG
          </Button>
        )}
        {onEmail && (
          <Button
            variant="outline"
            size="sm"
            onClick={onEmail}
            className="min-w-fit whitespace-nowrap"
          >
            <Mail className="h-4 w-4 mr-2" />
            Email
          </Button>
        )}
      </div>
    </div>
  );
}

