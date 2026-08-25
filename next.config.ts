import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
    resolveAlias: {
      // Stub Node.js built-ins for client bundles
      'fs': { browser: './lib/stubs/empty.ts' },
      'path': { browser: './lib/stubs/path_stub.ts' },
    },
  },
  // Allow real phone testing on local network
  allowedDevOrigins: ['192.168.31.195', '192.168.56.1'],

  // Prevent client bundles from trying to resolve Node.js built-ins (fs, path, etc.)
  // that are only used server-side inside mock_store.ts
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve = config.resolve ?? {};
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        fs: false,
        path: false,
        os: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
