import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker (disabled for local development)
  // output: 'standalone',

  // Allow cross-origin requests from production domain in development
  allowedDevOrigins: ['forsate.com', 'www.forsate.com', 'forsate.loc'],

  // Configure experimental server actions body size limit for file uploads
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },

  // Disable strict linting for Docker builds
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // API routes proxy configuration
  async rewrites() {
    const isDevelopment = process.env.NODE_ENV === 'development';
    return [
      {
        source: '/api/v1/:path*',
        destination: isDevelopment 
          ? 'http://localhost:5001/api/v1/:path*'
          : 'https://api.forsate.com/api/v1/:path*',
      },
      {
        source: '/images/:path*',
        destination: isDevelopment 
          ? 'http://localhost:5001/uploads/:path*'
          : 'https://api.forsate.com/uploads/:path*',
      },
    ];
  },

  images: {
    domains: ['images.unsplash.com', 'api.forsate.com', 'forsate.com', 'www.forsate.com', '95.216.90.219', 'lh3.googleusercontent.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.forsate.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'forsate.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'www.forsate.com',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: '95.216.90.219',
        port: '5001',
        pathname: '/uploads/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    INTERNAL_API_URL: process.env.INTERNAL_API_URL,
  },
  async headers() {
    return [
      {
        // Apply CORS headers to all API routes
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, PATCH, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, X-Requested-With, Accept, Origin, Cache-Control' },
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
        ],
      },
      {
        // Apply CORS headers to static files
        source: '/uploads/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cache-Control', value: 'public, max-age=31536000' },
        ],
      },
    ];
  },
  // Removed experimental allowedDevOrigins as it's not needed for Docker
};

export default withNextIntl(nextConfig);
