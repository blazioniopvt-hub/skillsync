/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@skillsync/ui', '@skillsync/types', '@skillsync/utils'],
  experimental: {
    optimizePackageImports: ['@skillsync/ui'],
  },
};

module.exports = nextConfig;