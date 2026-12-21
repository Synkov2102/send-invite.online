import { existsSync } from "node:fs";
import path from "node:path";
import { config as loadEnvFile } from "dotenv";
import type { NextConfig } from "next";

const rootFrontendEnv = path.join(__dirname, "..", ".env.frontend.local");

if (process.env.INVITE_E2E !== "1" && existsSync(rootFrontendEnv)) {
  loadEnvFile({ path: rootFrontendEnv });
}

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/$/, "");
const isDev = process.env.NODE_ENV !== "production";

// Hosts of the analytics counters (Метрика, GA4, Top.Mail.Ru) per their CSP docs.
// Inline scripts stay allowed: nonces would force dynamic rendering of every prerendered page.
const analyticsHosts =
  "https://mc.yandex.ru https://mc.yandex.com https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.mail.ru";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://yastatic.net ${analyticsHosts}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://avatars.yandex.net https://storage.yandexcloud.net https://static.tildacdn.com ${analyticsHosts}`,
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self'${isDev ? " ws:" : ""} ${analyticsHosts}`,
  // Webvisor of Метрика replays sessions in blob: frames.
  "frame-src 'self' blob: https://mc.yandex.ru https://mc.yandex.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

const nextConfig: NextConfig = {
  ...(process.env.INVITE_E2E === "1" ? { distDir: ".next-e2e" } : {}),
  transpilePackages: ["@invite/shared"],
  experimental: {
    proxyClientMaxBodySize: "30mb",
  },
  images: {
    // Next 16 allows only [75] by default and coerces anything else to it.
    // Photographic sources here are already lossy WebP — re-encoding at 75 double-compresses them.
    qualities: [75, 90],
    localPatterns: [
      {
        pathname: "/images/templates/**",
        search: "?v=20261017-2",
      },
      {
        pathname: "/images/**",
        search: "",
      },
      {
        // Blog images live in S3; the backend serves them under this first-party path.
        pathname: "/api/blog-images/**",
        search: "",
      },
      {
        pathname: "/images/templates/**",
          search: "?v=20260830-1",
        },
        {
          pathname: "/images/templates/**",
          search: "?v=20261004-2",
        },
      {
        pathname: "/images/templates/**",
        search: "?v=20261031",
      },
      {
        pathname: "/images/templates/**",
        search: "?v=20261102-1",
      },
      {
        pathname: "/images/templates/**",
        search: "?v=20261208-1",
      },
    ],
    remotePatterns: [
      {
        hostname: "avatars.yandex.net",
        pathname: "/get-yapic/**",
        protocol: "https",
      },
      {
        hostname: "storage.yandexcloud.net",
        pathname: "/**",
        protocol: "https",
      },
      {
        hostname: "static.tildacdn.com",
        pathname: "/**",
        protocol: "https",
      },
    ],
  },
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, ".."),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-XSS-Protection", value: "0" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-site" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        destination: `${apiBaseUrl}/api/:path*`,
        source: "/api/:path((?!auth/yandex).*)",
      },
    ];
  },
};

export default nextConfig;
