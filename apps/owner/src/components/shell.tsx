"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  CalendarDays,
  ChartColumnIncreasing,
  CircleUserRound,
  Grid2x2,
  House,
  LogOut,
  MessageCircle,
  Moon,
  ReceiptText,
  Sun,
  Tag,
  Undo2,
  Warehouse,
  ClipboardList,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { asset } from "@/lib/config";
import { useApi } from "@/lib/use-api";
import type { Overview } from "@/lib/types";
import { Avatar } from "./ui";
import { Sheet } from "./sheet";
import { useConfirm, useTheme } from "./providers";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number };

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

function Badge({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={`num flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-extrabold text-white ${className}`}>
      {n > 9 ? "9+" : n}
    </span>
  );
}

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="VIBES — بوابة الملّاك">
      <img src={asset(light ? "/logo-mark-white.png" : "/logo-mark-gold.png")} alt="" className="h-9 w-9 object-contain" />
      <span className="leading-none">
        <span className={`block text-lg font-black tracking-[0.2em] ${light ? "text-white" : "text-ink"}`} style={{ fontFamily: "var(--font-num)" }}>
          VIBES
        </span>
        <span className={`mt-0.5 block text-[10.5px] font-extrabold ${light ? "text-brass-light" : "text-accent"}`}>بوابة الملّاك</span>
      </span>
    </Link>
  );
}

function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { pref, setPref } = useTheme();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, [pref]);
  return (
    <button
      type="button"
      onClick={() => setPref(dark ? "light" : "dark")}
      className={compact ? "icon-btn" : "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-white/70 transition hover:bg-white/5 hover:text-white"}
      aria-label={dark ? "الوضع الفاتح" : "الوضع الليلي"}
    >
      {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      {!compact && <span>{dark ? "الوضع الفاتح" : "الوضع الليلي"}</span>}
    </button>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const confirm = useConfirm();
  const [moreOpen, setMoreOpen] = useState(false);
  const isProvider = user?.role === "PROVIDER";
  const badges = useBadgesGate(isProvider);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (!isProvider) router.replace("/join");
  }, [ready, user, isProvider, path, router]);

  useEffect(() => setMoreOpen(false), [path]);

  if (!ready || !user || !isProvider) return <Splash />;

  const primary: NavItem[] = [
    { href: "/", label: "لوحتي", icon: House },
    { href: "/bookings", label: "الحجوزات", icon: ClipboardList, badge: badges.pending },
    { href: "/calendar", label: "التقويم", icon: CalendarDays },
    { href: "/properties", label: "أماكني", icon: Warehouse },
    { href: "/messages", label: "الرسائل", icon: MessageCircle, badge: badges.chats },
  ];
  const secondary: NavItem[] = [
    { href: "/earnings", label: "الأرباح والتقارير", icon: ChartColumnIncreasing },
    { href: "/offers", label: "العروض السعرية", icon: Tag },
    { href: "/requests", label: "طلبات الإلغاء", icon: Undo2 },
    { href: "/invoices", label: "الفواتير", icon: ReceiptText },
    { href: "/notifications", label: "الإشعارات", icon: Bell, badge: badges.notes },
    { href: "/account", label: "الحساب والإعدادات", icon: CircleUserRound },
  ];
  const mobileTabs = primary.slice(0, 4);
  const moreActive = !mobileTabs.some((t) => isActive(path, t.href));

  async function signOut() {
    const ok = await confirm({ title: "تسجيل الخروج؟", message: "ستحتاج رقمك ورمزك السري للعودة.", confirmLabel: "خروج" });
    if (!ok) return;
    await logout();
    router.replace("/login");
  }

  return (
    <div className="min-h-dvh lg:pr-[17rem]">
      {/* ═══ الشريط الجانبي (حاسوب) ═══ */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-[17rem] flex-col bg-midnight text-white lg:flex">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(80%_40%_at_100%_0%,rgb(200_152_68/0.22),transparent_70%)]" />
        <div className="relative px-6 pb-6 pt-7">
          <Brand light />
        </div>
        <nav className="relative flex-1 space-y-1 overflow-y-auto px-3 pb-4 no-scrollbar">
          {primary.map((item) => (
            <SideLink key={item.href} item={item} active={isActive(path, item.href)} />
          ))}
          <p className="px-3 pb-1.5 pt-6 text-[11px] font-extrabold tracking-wider text-white/40">الإدارة</p>
          {secondary.map((item) => (
            <SideLink key={item.href} item={item} active={isActive(path, item.href)} />
          ))}
        </nav>
        <div className="relative space-y-1 border-t border-white/10 p-3">
          <ThemeSwitch />
          <Link href="/account" className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/5">
            <Avatar name={user.name || user.provider?.businessName} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-extrabold">{user.name || "مالك VIBES"}</span>
              <span className="block truncate text-[11px] text-white/50">{user.provider?.businessName || "حساب المالك"}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-[18px] w-[18px]" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* ═══ الشريط العلوي (هاتف) ═══ */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl safe-top lg:hidden">
        <div className="flex h-14 items-center gap-1 px-4">
          <div className="flex-1">
            <Brand />
          </div>
          <ThemeSwitch compact />
          <Link href="/notifications" className="icon-btn relative" aria-label="الإشعارات">
            <Bell className="h-5 w-5" />
            <Badge n={badges.notes} className="absolute -left-0.5 -top-0.5 h-4 min-w-4 text-[9px]" />
          </Link>
          <Link href="/account" aria-label="الحساب" className="ms-1">
            <Avatar name={user.name || user.provider?.businessName} size={34} />
          </Link>
        </div>
      </header>

      {/* ═══ شريط أعلى الحاسوب ═══ */}
      <div className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-2 border-b border-line bg-canvas/80 px-8 backdrop-blur-xl lg:flex no-print">
        <Link href="/messages" className="icon-btn relative" aria-label="الرسائل">
          <MessageCircle className="h-5 w-5" />
          <Badge n={badges.chats} className="absolute -left-0.5 -top-0.5 h-4 min-w-4 text-[9px]" />
        </Link>
        <Link href="/notifications" className="icon-btn relative" aria-label="الإشعارات">
          <Bell className="h-5 w-5" />
          <Badge n={badges.notes} className="absolute -left-0.5 -top-0.5 h-4 min-w-4 text-[9px]" />
        </Link>
      </div>

      <main className="mx-auto w-full max-w-[1200px] px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
        {children}
      </main>

      {/* ═══ شريط التبويبات السفلي (هاتف) ═══ */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 backdrop-blur-xl safe-bottom lg:hidden no-print">
        <div className="mx-auto grid h-16 max-w-xl grid-cols-5">
          {mobileTabs.map((t) => (
            <TabLink key={t.href} item={t} active={isActive(path, t.href)} />
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold ${moreActive ? "text-ink" : "text-ink-3"}`}
          >
            <span className={`relative flex h-8 w-12 items-center justify-center rounded-full transition ${moreActive ? "bg-brass-pale text-accent" : ""}`}>
              <Grid2x2 className="h-5 w-5" />
              {badges.chats + badges.notes > 0 && <span className="absolute right-2.5 top-1 h-2 w-2 rounded-full bg-danger" />}
            </span>
            المزيد
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="المزيد" size="sm">
        <div className="grid grid-cols-3 gap-2 p-4">
          {[primary[4], ...secondary].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`tap relative flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-center text-xs font-extrabold ${
                isActive(path, item.href) ? "border-brass bg-brass-pale text-accent" : "border-line bg-surface-2"
              }`}
            >
              <item.icon className="h-6 w-6" />
              {item.label}
              <Badge n={item.badge} className="absolute left-2 top-2" />
            </Link>
          ))}
        </div>
        <div className="px-4 pb-5">
          <button type="button" onClick={signOut} className="btn btn-danger-soft w-full">
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </button>
        </div>
      </Sheet>
    </div>
  );
}

/** الشارات تُطلب فقط بعد التأكد من أن الحساب مالك. */
function useBadgesGate(enabled: boolean) {
  const overview = useApi<Overview>(enabled ? "/api/provider/overview" : null, { refreshMs: 60_000 });
  const chats = useApi<{ unread: number }>(enabled ? "/api/conversations/unread" : null, { refreshMs: 30_000 });
  const notes = useApi<{ unread: number }>(enabled ? "/api/notifications/unread" : null, { refreshMs: 45_000 });
  return {
    pending: overview.data?.pendingBookings ?? 0,
    chats: chats.data?.unread ?? 0,
    notes: notes.data?.unread ?? 0,
  };
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
        active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
      }`}
    >
      {active && <span className="absolute inset-y-2 right-0 w-1 rounded-l-full bg-brass" />}
      <item.icon className={`h-[18px] w-[18px] ${active ? "text-brass-light" : ""}`} />
      <span className="flex-1">{item.label}</span>
      <Badge n={item.badge} />
    </Link>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link href={item.href} className={`flex flex-col items-center justify-center gap-1 text-[11px] font-extrabold ${active ? "text-ink" : "text-ink-3"}`}>
      <span className={`relative flex h-8 w-12 items-center justify-center rounded-full transition ${active ? "bg-brass-pale text-accent" : ""}`}>
        <item.icon className="h-5 w-5" />
        <Badge n={item.badge} className="absolute -top-1 left-0 h-4 min-w-4 text-[9px]" />
      </span>
      {item.label}
    </Link>
  );
}

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas">
      <img src={asset("/logo-mark-gold.png")} alt="" className="h-16 w-16 animate-pulse object-contain" />
      <p className="text-sm font-bold text-ink-3">بوابة الملّاك</p>
    </div>
  );
}

