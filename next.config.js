const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Skip ESLint during builds - warnings in service files don't affect runtime
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  serverExternalPackages: [
    '@sendgrid/mail',
    '@sendgrid/client',
    'axios',
    'form-data',
    'has-tostringtag',
    'es-set-tostringtag'
  ],

  // Image optimization
  images: {
    unoptimized: process.env.ELECTRON === 'true',
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.lootops.me',
        port: '',
        pathname: '/**',
      },
      // AliExpress / AliCDN / Alibaba
      {
        protocol: 'https',
        hostname: '**.alicdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.aliexpress.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.alibaba.com',
        port: '',
        pathname: '/**',
      },
      // Amazon
      {
        protocol: 'https',
        hostname: '**.amazon.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.media-amazon.com',
        port: '',
        pathname: '/**',
      },
      // General CDNs & suppliers
      {
        protocol: 'https',
        hostname: '**.temu.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.shein.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.ebay.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.ebayimg.com',
        port: '',
        pathname: '/**',
      },
      // Placehold & misc
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
        port: '',
        pathname: '/**',
      },
    ],
  },

  turbopack: {
    root: __dirname,
  },

  // Code splitting and optimization
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-label',
      '@radix-ui/react-progress',
      '@radix-ui/react-slot',
      'recharts',
      'sonner',
    ],
  },

  // Webpack optimizations
  webpack: (config, { isServer, dev }) => {
    // Fix resolution for has-tostringtag
    config.resolve.alias = {
      ...config.resolve.alias,
      'has-tostringtag/shams': path.resolve(__dirname, 'node_modules/has-tostringtag/shams.js'),
    };

    // Exclude Node.js modules from client bundle
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
        'fs/promises': false,
      };

      // Exclude Node.js-only packages from client bundle
      config.externals = config.externals || [];
      config.externals.push({
        'nodemailer': 'commonjs nodemailer',
        '@sendgrid/mail': 'commonjs @sendgrid/mail',
        '@sendgrid/helpers': 'commonjs @sendgrid/helpers',
      });

      // Optimize for production builds
      if (!dev) {
        // Keeping it empty so Next.js default optimization takes place
      }
    }
    return config;
  },

  // Headers for security and performance
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(self)'
          },
          {
            key: 'Content-Security-Policy',
            value: "img-src 'self' data: blob: https://storage.lootops.me https://firebasestorage.googleapis.com https://*.googleusercontent.com https://images.unsplash.com https://api.dicebear.com https://i.pravatar.cc https://placehold.co https://www.transparenttextures.com https://lh3.googleusercontent.com *;"
          },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // Output configuration for Electron
  output: 'standalone',

  ...(process.env.ELECTRON !== 'true' && {
    async redirects() {
      return [
        { source: '/about', destination: 'https://about.subhanh.com/', permanent: false },
        { source: '/support', destination: 'https://support.subhanh.com/', permanent: false },
        { source: '/contact', destination: 'https://support.subhanh.com/', permanent: false },
      ];
    },
  }),

  // Disable server-side features in Electron
  ...(process.env.ELECTRON === 'true' && {
    output: 'export',
    trailingSlash: true,
  }),
}

module.exports = nextConfig

