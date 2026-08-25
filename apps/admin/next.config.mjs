/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@unsaid/api-client', '@unsaid/types', '@unsaid/design-tokens'],
};
export default nextConfig;
