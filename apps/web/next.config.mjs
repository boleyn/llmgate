/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@llm-gate/global', '@llm-gate/service', '@llm-gate/ui'],
  async rewrites() {
    return [
      {
        source: '/v1/:path*',
        destination: '/api/v1/:path*'
      }
    ];
  }
};

export default nextConfig;
