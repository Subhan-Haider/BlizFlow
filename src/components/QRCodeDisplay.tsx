'use client';

import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  level?: 'L' | 'M' | 'Q' | 'H';
  includeMargin?: boolean;
}

export default function QRCodeDisplay({ value, size = 200, level = 'M', includeMargin = true }: QRCodeDisplayProps) {
  return <QRCodeSVG value={value} size={size} level={level} includeMargin={includeMargin} />;
}

