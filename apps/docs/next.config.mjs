import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

const basePath =
  process.env.NODE_ENV === 'production' ? '/discord.js-selfbot' : '';

/** @type {import('next').NextConfig} */
const config = {
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  experimental: {
    // Native Go route handlers (app/api/experiment/route.go). Always dynamic,
    // so this app can no longer be statically exported.
    goRoutes: true,
    optimizePackageImports: [
      'lucide-react',
      'fumadocs-ui',
      'fumadocs-core',
      'shiki',
    ],
    turbopackFileSystemCacheForBuild: !process.env.CI,
    turbopackRustReactCompiler: true,
  },
  images: {
    unoptimized: true,
  },
  reactCompiler: true,
  reactStrictMode: true,
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: Boolean(process.env.CI),
  },
};

export default withMDX(config);
