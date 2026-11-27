import type { NextConfig } from "next";

// الإنتاج: يُقدَّم خلف nginx على مسار /owner — القيمة تُمرَّر وقت البناء
// (NEXT_PUBLIC_BASE_PATH في Dockerfile) ويعمل محلياً بدونها.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || undefined;

const nextConfig: NextConfig = {
  output: "standalone",
  basePath,
  poweredByHeader: false,
  devIndicators: false,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  // عامل الخدمة يتحكم في /owner نفسه (بلا شرطة أخيرة) لا في /owner/ فقط
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: basePath || "/" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
