import type { Booking, BookingStatus, PropertyType, Shift } from "./types";

export const MONTHS = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
];
export const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export const WEEKDAYS_SHORT = ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"];

export function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

const fmt = new Intl.NumberFormat("en-US");

/** 1,250,000 */
export function money(v: unknown) {
  return fmt.format(Math.round(num(v)));
}

/** 1.25M / 750K */
export function moneyShort(v: unknown) {
  const n = num(v);
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(n / 1_000)}K`;
  return fmt.format(Math.round(n));
}
function trim(n: number) {
  const fixed = n.toFixed(Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : 2);
  return fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
}

/** المبلغ الذي يستلمه المالك (المنصة تتحمل خصم الولاء). */
export function ownerAmount(b: Pick<Booking, "totalPrice" | "loyaltyDiscount">) {
  return num(b.totalPrice) + num(b.loyaltyDiscount);
}

/** يحوّل التاريخ إلى يوم محلي بدون وقت من سلسلة ISO (الحجوزات مخزنة UTC منتصف الليل). */
export function dayOf(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function today() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** «الخميس 4 تشرين الثاني» */
export function longDate(d: Date, withYear = false) {
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ""}`;
}

/** «4 تشرين الثاني» */
export function shortDate(d: Date) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** «اليوم»، «غداً»، «بعد 3 أيام»… */
export function relativeDay(d: Date) {
  const diff = Math.round((d.getTime() - today().getTime()) / 86_400_000);
  if (diff === 0) return "اليوم";
  if (diff === 1) return "غداً";
  if (diff === -1) return "أمس";
  if (diff >= 2 && diff <= 6) return `بعد ${diff} أيام`;
  if (diff >= 7 && diff <= 10) return `بعد ${diff} يوماً`;
  return shortDate(d);
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "الآن";
  if (s < 3600) return `منذ ${Math.floor(s / 60)} د`;
  if (s < 86400) return `منذ ${Math.floor(s / 3600)} س`;
  const d = Math.floor(s / 86400);
  if (d === 1) return "أمس";
  if (d < 7) return `منذ ${d} أيام`;
  return shortDate(new Date(iso));
}

export function clock(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function greeting(name?: string | null) {
  const h = new Date().getHours();
  const base = h < 12 ? "صباح الخير" : h < 18 ? "نهارك سعيد" : "مساء الخير";
  return name ? `${base}، ${name}` : base;
}

// ─── الحالات ───
export const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "بانتظار التأكيد",
  AWAITING_PAYMENT: "بانتظار الدفع",
  CONFIRMED: "مؤكد",
  CANCELLED: "ملغى",
  COMPLETED: "مكتمل",
  DISPUTED: "نزاع",
};

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "brass" | "violet";

export function statusTone(s: BookingStatus): Tone {
  if (s === "CONFIRMED" || s === "COMPLETED") return "success";
  if (s === "CANCELLED") return "danger";
  if (s === "DISPUTED") return "violet";
  return "warning";
}

export const SHIFT_LABEL: Record<Shift, string> = { MORNING: "صباحي", EVENING: "مسائي", FULL: "يوم كامل" };
export const SHIFT_SHORT: Record<Shift, string> = { MORNING: "صباح", EVENING: "مساء", FULL: "يوم كامل" };
export const SHIFT_ORDER: Shift[] = ["MORNING", "EVENING", "FULL"];

/** ألوان الشفتات (نفس هوية التطبيق). */
export const SHIFT_COLOR: Record<Shift, string> = {
  MORNING: "#d97706",
  EVENING: "#4f46e5",
  FULL: "var(--c-shift-full)",
};
export const EXTERNAL_COLOR = "#a5813a";

export function shiftOf(b: Pick<Booking, "shift">): Shift {
  return b.shift === "MORNING" || b.shift === "EVENING" ? b.shift : "FULL";
}

export const TYPE_LABEL: Record<PropertyType, string> = { FARM: "مزرعة", HALL: "قاعة", DECORATION: "تزيين" };

export const PROPERTY_STATUS: Record<string, { label: string; tone: Tone }> = {
  APPROVED: { label: "منشور", tone: "success" },
  PENDING: { label: "بانتظار المراجعة", tone: "warning" },
  REJECTED: { label: "مرفوض", tone: "danger" },
};

export function guestName(b: Booking) {
  return b.guestName || b.user?.name || displayPhone(b.user?.phone || b.guestPhone) || "ضيف";
}

export function guestPhone(b: Booking) {
  return b.user?.phone || b.guestPhone || null;
}

export function isExternal(b: Booking) {
  return b.origin === "EXTERNAL";
}

/** رقم للعرض: 9647701234567 → 0770 123 4567 */
export function displayPhone(p?: string | null) {
  if (!p) return "";
  const digits = p.replace(/\D/g, "");
  if (digits.startsWith("964") && digits.length === 13) {
    const local = `0${digits.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return p;
}

export function waLink(p: string) {
  let digits = p.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `964${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

export function normalizePhone(raw: string) {
  let phone = raw.trim().replace(/[\s-]/g, "").replace(/^\+/, "");
  phone = phone.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (phone.startsWith("00")) phone = phone.slice(2);
  if (phone.startsWith("07") && phone.length === 11) phone = `964${phone.slice(1)}`;
  if (phone.startsWith("7") && phone.length === 10) phone = `964${phone}`;
  return phone;
}

/** يحوّل الأرقام العربية-الهندية ويزيل الفواصل قبل التحويل لرقم. */
export function parseAmount(raw: string): number | null {
  const s = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[,\s،]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
