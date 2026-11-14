import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Next's development badge would sit on the rail or the tab bar in every corner; errors still open its overlay.
  devIndicators: false,
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
    // TMDB posters and backdrops
    remotePatterns: [{ protocol: 'https', hostname: 'image.tmdb.org', pathname: '/t/p/**' }],
  },
  // The root URL goes to /tr or /en depending on the browser language.
  async redirects() {
    return [
      { source: '/', has: [{ type: 'header', key: 'accept-language', value: '(?:tr).*' }], destination: '/tr', permanent: false },
      { source: '/', destination: '/en', permanent: false },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
