import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@unsaid/api-client', '@unsaid/types', '@unsaid/design-tokens'],
};
export default nextConfig;
