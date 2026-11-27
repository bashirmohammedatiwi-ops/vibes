/** عنوان الـ API — في المتصفح: نفس الموقع (الـ API تحت /api)،
 *  وعلى localhost: NEXT_PUBLIC_API_URL (مثلاً http://localhost:3100). */
export function apiBase(): string {
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return process.env.NEXT_PUBLIC_API_URL || "https://vibesiraq.com";
    }
    return origin;
  }
  return process.env.NEXT_PUBLIC_API_URL || "https://vibesiraq.com";
}

/** مسار البوابة داخل الموقع (/owner في الإنتاج). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

/** رابط ملف من public مع مراعاة basePath. */
export function asset(path: string) {
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

/** موقع الزبائن (لفتح صفحة المكان العامة). */
export function publicSite(): string {
  if (typeof window !== "undefined") {
    const { hostname, origin } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") return "https://vibesiraq.com";
    return origin;
  }
  return "https://vibesiraq.com";
}

/** رابط صورة وسائط: يحوّل الروابط النسبية إلى عنوان الـ API. */
export function mediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  return `${apiBase()}${url.startsWith("/") ? url : `/${url}`}`;
}
