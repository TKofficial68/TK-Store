import type { NextConfig } from "next";

const development = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com https://www.gstatic.com https://www.recaptcha.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https: wss:${development ? " http://127.0.0.1:9099 http://localhost:9099 ws:" : ""}`,
  "frame-src 'self' https://*.firebaseapp.com https://www.google.com https://www.recaptcha.net",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  ...(development ? { allowedDevOrigins: ["127.0.0.1", "localhost"] } : {}),
  async redirects() {
    return [{ source: "/uploads/:path*", destination: "/api/files/:path*", permanent: false }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
      ],
    }];
  },
};

export default nextConfig;
