import type { NextConfig } from "next"

import { withPayload } from "@payloadcms/next/withPayload"

const nextConfig: NextConfig = {
  allowedDevOrigins: ["194.36.85.25"],
  // Talent inquiry attaches a file (4 MB cap) to a Server Action; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  async redirects() {
    return [
      {
        source: "/writing/chatgpt-dreaming-v3-agent-memory",
        destination: "/writing/chatgpt-dreaming-v3-agent-memory-lessons",
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [{ source: "/sitemap.xml", destination: "/sitemap-index.xml" }]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Subdomains stay allowed so admin live preview can frame the site.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.thefalcon.dev" },
        ],
      },
      {
        source: "/giscus/:theme.css",
        headers: [{ key: "Access-Control-Allow-Origin", value: "https://giscus.app" }],
      },
      {
        source: "/fonts/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "https://giscus.app" },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/writing/:slug",
        headers: [
          {
            key: "Vary",
            value: "Accept, User-Agent",
          },
        ],
      },
    ]
  },
  images: {
    loaderFile: "./src/lib/cloudflare-image-loader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.thefalcon.dev",
      },
    ],
  },
}

export default withPayload(nextConfig)
