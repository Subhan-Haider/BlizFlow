import { NextRequest, NextResponse } from 'next/server';

/**
 * Dynamic icon generation endpoint
 * Generates PWA icons on-the-fly if they don't exist
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ size: string }> }
) {
  try {
    const { size: sizeParam } = await params;
    const finalSizeParam = sizeParam || 'icon-192x192.png';
    const size = parseInt(finalSizeParam.replace('icon-', '').replace('.png', '').split('x')[0] || '192');

    // Validate size
    if (isNaN(size) || size < 16 || size > 1024) {
      return new NextResponse('Invalid icon size', { status: 400 });
    }

    const svg = `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2563eb" />
            <stop offset="50%" stop-color="#3b82f6" />
            <stop offset="100%" stop-color="#6366f1" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        <circle cx="50" cy="50" r="45" stroke="url(#logo-gradient)" stroke-width="1.5" stroke-dasharray="150 100" opacity="0.2" />
        <path d="M30 50C30 35 45 25 50 25C55 25 70 35 70 50C70 65 55 75 50 75C45 75 30 65 30 50Z" stroke="url(#logo-gradient)" stroke-width="8" stroke-linecap="round" />
        <path d="M40 50C40 42 46 38 50 38C54 38 60 42 60 50C60 58 54 62 50 62C46 62 40 58 40 50Z" fill="url(#logo-gradient)" />
        <circle cx="50" cy="50" r="4" fill="white" filter="url(#glow)" />
      </svg>
    `.trim();

    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: any) {
    console.error('Error generating icon:', error);
    return new NextResponse('Error generating icon', { status: 500 });
  }
}

