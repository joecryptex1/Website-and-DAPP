/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  //swcMinify: false,
  transpilePackages: ["@walletconnect/ethereum-provider", "@cryptex/ui"],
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
