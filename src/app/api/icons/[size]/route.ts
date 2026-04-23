import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

/**
 * Dynamic icon generation endpoint
 * Serves the actual brand logo instead of the old hardcoded SVG
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ size: string }> }
) {
  try {
    const { size: sizeParam } = await params;
    
    // Path to the real logo
    const logoPath = path.join(process.cwd(), 'public', 'logo.png');
    
    if (fs.existsSync(logoPath)) {
        const fileBuffer = fs.readFileSync(logoPath);
        return new NextResponse(fileBuffer, {
            headers: {
                'Content-Type': 'image/png',
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    }

    // Fallback to a simple SVG if file not found
    const svg = `
      <svg width="192" height="192" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="100" height="100" rx="20" fill="#2563eb" />
        <path d="M30 70V30H50C60 30 65 35 65 42C65 48 60 52 53 52C62 52 68 57 68 65C68 73 62 78 52 78H30" stroke="white" stroke-width="8" />
      </svg>
    `.trim();

    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: any) {
    console.error('Error serving icon:', error);
    return new NextResponse('Error serving icon', { status: 500 });
  }
}
