import type { Metadata, Viewport } from "next";
import { Cairo, Montserrat } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { AppProviders } from "@/components/providers";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap", weight: ["600", "700", "800"] });

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

export const metadata: Metadata = {
  title: { default: "بوابة الملّاك — VIBES", template: "%s · بوابة الملّاك" },
  description: "أدر حجوزات مزرعتك وقاعتك، التقويم، الأسعار والأرباح من مكان واحد — على الهاتف والحاسوب.",
  applicationName: "VIBES Owner",
  manifest: `${base}/manifest.webmanifest`,
  robots: { index: false, follow: false },
  icons: {
    icon: `${base}/favicon.png`,
    apple: `${base}/apple-touch-icon.png`,
  },
  appleWebApp: { capable: true, title: "VIBES ملّاك", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0f2138",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// يطبّق المظهر قبل الرسم لتجنب الوميض
const themeScript = `(function(){try{var p=localStorage.getItem('vibes_owner_theme')||'system';var d=p==='dark'||(p==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${montserrat.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-canvas">
        <AuthProvider>
          <AppProviders>{children}</AppProviders>
        </AuthProvider>
      </body>
    </html>
  );
}
