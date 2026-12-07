import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['three'],
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
