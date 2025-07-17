/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable SWC minification to avoid worker file conflicts
  swcMinify: false,
  transpilePackages: ["@walletconnect/ethereum-provider"],
  webpack: (config, { isServer }) => {
    // Fix for Node.js modules in browser
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };

    return config;
  },
};

export default nextConfig;
