import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: base || "/",
    name: "VIBES — بوابة الملّاك",
    short_name: "VIBES ملّاك",
    description: "إدارة الحجوزات والتقويم والأسعار والأرباح لأصحاب المزارع والقاعات.",
    start_url: base || "/",
    scope: base || "/",
    display: "standalone",
    orientation: "any",
    dir: "rtl",
    lang: "ar",
    background_color: "#0f2138",
    theme_color: "#0f2138",
    categories: ["business", "productivity"],
    icons: [
      { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${base}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "الحجوزات", url: `${base}/bookings` },
      { name: "التقويم", url: `${base}/calendar` },
      { name: "الرسائل", url: `${base}/messages` },
    ],
  };
}
